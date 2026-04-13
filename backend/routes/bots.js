const express = require('express');
const crypto  = require('crypto');
const pool    = require('../db/pool');
const { requireApiKey } = require('../middleware/auth');
const router  = express.Router();

router.use(requireApiKey);

// Bots — white-label Discord bots
router.get('/', async (_req, res) => {
    const { rows } = await pool.query(
        `SELECT id, brand_id, client_id, guild_id, status, created_at FROM bots ORDER BY created_at DESC`
    );
    res.json({ success: true, data: rows });
});
router.post('/', async (req, res) => {
    try {
        const { brand_id, client_id, token, guild_id } = req.body;
        if (!token) return res.status(400).json({ success: false, message: 'token required.' });
        // Encrypt token with master key before storing
        const { encrypt } = require('../services/crypto');
        const key = process.env.PAYLOAD_MASTER_KEY;
        const enc = encrypt(Buffer.from(token), key);
        const tokenEnc = JSON.stringify(enc);
        const { rows } = await pool.query(
            'INSERT INTO bots (brand_id,client_id,token_enc,guild_id) VALUES ($1,$2,$3,$4) RETURNING id,brand_id,client_id,guild_id,status,created_at',
            [brand_id || null, client_id || null, tokenEnc, guild_id || null]
        );
        req.audit('bot.create', { targetType: 'bot', targetId: rows[0].id });
        res.status(201).json({ success: true, data: rows[0] });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});
router.patch('/:id', async (req, res) => {
    try {
        const { status, guild_id } = req.body;
        const { rows } = await pool.query(
            'UPDATE bots SET status=COALESCE($1,status), guild_id=COALESCE($2,guild_id) WHERE id=$3 RETURNING id,status,guild_id',
            [status, guild_id, req.params.id]
        );
        if (!rows.length) return res.status(404).json({ success: false, message: 'Bot not found.' });
        res.json({ success: true, data: rows[0] });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});
router.delete('/:id', async (req, res) => {
    await pool.query('DELETE FROM bots WHERE id=$1', [req.params.id]);
    req.audit('bot.delete', { targetType: 'bot', targetId: req.params.id });
    res.json({ success: true, message: 'Bot deleted.' });
});

module.exports = router;
