const express = require('express');
const multer  = require('multer');
const crypto  = require('crypto');
const path    = require('path');
const fs      = require('fs');
const pool    = require('../db/pool');
const { requireApiKey } = require('../middleware/auth');
const { generateFileKey, encryptFile, hashFile } = require('../services/crypto');
const router  = express.Router();

router.use(requireApiKey);

const STORAGE = path.resolve(process.env.STORAGE_PATH || './storage');
if (!fs.existsSync(STORAGE)) fs.mkdirSync(STORAGE, { recursive: true });

// Multer — store to tmp first, then encrypt
const upload = multer({
    dest: path.join(STORAGE, 'tmp'),
    limits: { fileSize: 200 * 1024 * 1024 }, // 200 MB max
    fileFilter: (_req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        if (['.exe', '.dll', '.bin'].includes(ext)) cb(null, true);
        else cb(new Error('Only .exe, .dll, .bin files are allowed.'));
    },
});

// ─── GET /v1/files ────────────────────────────────────────────────────────────
router.get('/', async (req, res) => {
    try {
        const { rows } = await pool.query(
            `SELECT id, brand_id, name, original_name, sha256, size_bytes, created_at, updated_at
             FROM files ORDER BY created_at DESC`
        );
        res.json({ success: true, data: rows });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ─── POST /v1/files ─── Upload ────────────────────────────────────────────────
router.post('/', upload.single('file'), async (req, res) => {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded.' });

    const tmpPath = req.file.path;
    try {
        const { brand_id, name } = req.body;
        const origName  = req.file.originalname;

        // 1. Generate per-file AES-256 key
        const fileKey = generateFileKey();

        // 2. Hash original (before encryption)
        const sha256 = hashFile(tmpPath);

        // 3. Encrypt and save
        const encBuf    = encryptFile(tmpPath, fileKey);
        const encName   = crypto.randomBytes(16).toString('hex') + '.enc';
        const finalPath = path.join(STORAGE, encName);
        fs.writeFileSync(finalPath, encBuf);
        fs.unlinkSync(tmpPath); // remove tmp

        // 4. Insert DB record
        const { rows } = await pool.query(
            `INSERT INTO files (brand_id, name, original_name, path, sha256, encryption_key, size_bytes)
             VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id, name, original_name, sha256, size_bytes, created_at`,
            [brand_id || null, name || origName, origName, finalPath, sha256, fileKey, encBuf.length]
        );

        req.audit('file.upload', { targetType: 'file', targetId: rows[0].id });
        res.status(201).json({ success: true, data: rows[0] });
    } catch (err) {
        if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
        console.error('[files/upload]', err.message);
        res.status(500).json({ success: false, message: err.message });
    }
});

// ─── PATCH /v1/files/:id ─── Replace / Update ────────────────────────────────
router.patch('/:id', upload.single('file'), async (req, res) => {
    try {
        const { name } = req.body;
        let updateFields = [];
        let vals = [];
        let i = 1;

        if (name) { updateFields.push(`name = $${i++}`); vals.push(name); }

        if (req.file) {
            const tmpPath = req.file.path;
            const { rows: cur } = await pool.query('SELECT * FROM files WHERE id = $1', [req.params.id]);
            if (!cur.length) { fs.unlinkSync(tmpPath); return res.status(404).json({ success: false, message: 'File not found.' }); }

            const fileKey = generateFileKey();
            const sha256  = hashFile(tmpPath);
            const encBuf  = encryptFile(tmpPath, fileKey);
            const encName = crypto.randomBytes(16).toString('hex') + '.enc';
            const finalPath = path.join(STORAGE, encName);

            fs.writeFileSync(finalPath, encBuf);
            fs.unlinkSync(tmpPath);
            // Remove old file
            if (cur[0].path && fs.existsSync(cur[0].path)) fs.unlinkSync(cur[0].path);

            updateFields.push(`path = $${i++}`, `sha256 = $${i++}`, `encryption_key = $${i++}`,
                              `size_bytes = $${i++}`, `original_name = $${i++}`, `updated_at = NOW()`);
            vals.push(finalPath, sha256, fileKey, encBuf.length, req.file.originalname);
        }

        if (!updateFields.length) return res.status(400).json({ success: false, message: 'Nothing to update.' });

        vals.push(req.params.id);
        const { rows } = await pool.query(
            `UPDATE files SET ${updateFields.join(', ')} WHERE id = $${i} RETURNING id, name, sha256, size_bytes, updated_at`,
            vals
        );
        if (!rows.length) return res.status(404).json({ success: false, message: 'File not found.' });
        req.audit('file.update', { targetType: 'file', targetId: req.params.id });
        res.json({ success: true, data: rows[0] });
    } catch (err) {
        if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        res.status(500).json({ success: false, message: err.message });
    }
});

module.exports = router;
