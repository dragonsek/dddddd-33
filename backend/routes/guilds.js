const express = require('express');
const pool    = require('../db/pool');
const { requireApiKey } = require('../middleware/auth');
const router  = express.Router();

router.use(requireApiKey);

// Guilds
router.get('/', async (_req, res) => {
    const { rows } = await pool.query(
        `SELECT g.*, b.name AS brand_name FROM guilds g LEFT JOIN brands b ON b.id=g.brand_id ORDER BY g.setup_at DESC`
    );
    res.json({ success: true, data: rows });
});
router.post('/setup', async (req, res) => {
    try {
        const { guild_id, brand_id, owner_discord_id, config } = req.body;
        if (!guild_id) return res.status(400).json({ success: false, message: 'guild_id required.' });
        const { rows } = await pool.query(
            `INSERT INTO guilds (guild_id, brand_id, owner_discord_id, config)
             VALUES ($1,$2,$3,$4)
             ON CONFLICT (guild_id) DO UPDATE SET brand_id=$2, owner_discord_id=$3, config=$4
             RETURNING *`,
            [guild_id, brand_id || null, owner_discord_id || null, JSON.stringify(config || {})]
        );
        req.audit('guild.setup', { targetType: 'guild', targetId: guild_id });
        res.status(201).json({ success: true, data: rows[0] });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});
router.patch('/:id', async (req, res) => {
    try {
        const { brand_id, owner_discord_id, config } = req.body;
        const { rows } = await pool.query(
            `UPDATE guilds SET brand_id=COALESCE($1,brand_id), owner_discord_id=COALESCE($2,owner_discord_id),
             config=COALESCE($3,config) WHERE id=$4 OR guild_id=$4 RETURNING *`,
            [brand_id, owner_discord_id, config ? JSON.stringify(config) : null, req.params.id]
        );
        if (!rows.length) return res.status(404).json({ success: false, message: 'Guild not found.' });
        res.json({ success: true, data: rows[0] });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});
router.delete('/:id', async (req, res) => {
    await pool.query('DELETE FROM guilds WHERE id=$1 OR guild_id=$1', [req.params.id]);
    req.audit('guild.delete', { targetType: 'guild', targetId: req.params.id });
    res.json({ success: true, message: 'Guild removed.' });
});

module.exports = router;
