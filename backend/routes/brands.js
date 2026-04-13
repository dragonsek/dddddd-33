const express = require('express');
const pool    = require('../db/pool');
const { requireApiKey } = require('../middleware/auth');
const router  = express.Router();

router.use(requireApiKey);

// Brands CRUD
router.get('/', async (_req, res) => {
    const { rows } = await pool.query('SELECT * FROM brands ORDER BY created_at DESC');
    res.json({ success: true, data: rows });
});
router.get('/:id', async (req, res) => {
    const { rows } = await pool.query('SELECT * FROM brands WHERE id::text=$1 OR slug=$1', [req.params.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Brand not found.' });
    res.json({ success: true, data: rows[0] });
});
router.post('/', async (req, res) => {
    try {
        const { name, slug, logo_url, discord_guild_id } = req.body;
        const { rows } = await pool.query(
            'INSERT INTO brands (name,slug,logo_url,discord_guild_id) VALUES ($1,$2,$3,$4) RETURNING *',
            [name, slug, logo_url || null, discord_guild_id || null]
        );
        req.audit('brand.create', { targetType: 'brand', targetId: rows[0].id });
        res.status(201).json({ success: true, data: rows[0] });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});
router.patch('/:id', async (req, res) => {
    try {
        const { name, slug, logo_url, discord_guild_id } = req.body;
        const { rows } = await pool.query(
            `UPDATE brands SET name=COALESCE($1,name), slug=COALESCE($2,slug),
             logo_url=COALESCE($3,logo_url), discord_guild_id=COALESCE($4,discord_guild_id)
             WHERE id::text=$5 RETURNING *`,
            [name, slug, logo_url, discord_guild_id, req.params.id]
        );
        if (!rows.length) return res.status(404).json({ success: false, message: 'Brand not found.' });
        res.json({ success: true, data: rows[0] });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});
router.delete('/:id', async (req, res) => {
    await pool.query('DELETE FROM brands WHERE id::text=$1', [req.params.id]);
    req.audit('brand.delete', { targetType: 'brand', targetId: req.params.id });
    res.json({ success: true, message: 'Brand deleted.' });
});

module.exports = router;
