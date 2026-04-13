const express = require('express');
const pool    = require('../db/pool');
const { requireApiKey } = require('../middleware/auth');
const router  = express.Router();

router.use(requireApiKey);

// GET /v1/steams
router.get('/', async (req, res) => {
    try {
        const { rows } = await pool.query(
            `SELECT sa.*, u.discord_username FROM steam_accounts sa
             LEFT JOIN users u ON u.id = sa.user_id
             ORDER BY sa.created_at DESC`
        );
        res.json({ success: true, data: rows });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// POST /v1/steams — add a Steam account
router.post('/', async (req, res) => {
    try {
        const { user_id, steam_id } = req.body;
        if (!steam_id) return res.status(400).json({ success: false, message: 'steam_id required.' });
        const { rows } = await pool.query(
            `INSERT INTO steam_accounts (user_id, steam_id) VALUES ($1, $2)
             ON CONFLICT (steam_id) DO UPDATE SET user_id = $1
             RETURNING *`,
            [user_id || null, steam_id]
        );
        req.audit('steam.add', { targetType: 'steam', targetId: steam_id });
        res.status(201).json({ success: true, data: rows[0] });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET /v1/steams/recent — recently banned accounts (last N days)
router.get('/recent', async (req, res) => {
    try {
        const days = parseInt(req.query.days) || 30;
        const { rows } = await pool.query(
            `SELECT sa.*, u.discord_username FROM steam_accounts sa
             LEFT JOIN users u ON u.id = sa.user_id
             WHERE (sa.vac_bans > 0 OR sa.game_bans > 0)
               AND sa.last_ban_days IS NOT NULL
               AND sa.last_ban_days <= $1
             ORDER BY sa.last_ban_days ASC`,
            [days]
        );
        res.json({ success: true, data: rows });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET /v1/steams/all-time — all accounts that ever got banned
router.get('/all-time', async (req, res) => {
    try {
        const { rows } = await pool.query(
            `SELECT sa.*, u.discord_username FROM steam_accounts sa
             LEFT JOIN users u ON u.id = sa.user_id
             WHERE sa.vac_bans > 0 OR sa.game_bans > 0
             ORDER BY sa.last_ban_days ASC NULLS LAST`
        );
        res.json({ success: true, data: rows });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// POST /v1/steams/reset — reset ban counters within N days
router.post('/reset', async (req, res) => {
    try {
        const { days } = req.body;
        if (!days) return res.status(400).json({ success: false, message: 'days required.' });
        const { rows } = await pool.query(
            `UPDATE steam_accounts SET vac_bans = 0, game_bans = 0, last_ban_days = NULL
             WHERE last_ban_days IS NOT NULL AND last_ban_days <= $1
             RETURNING id`,
            [parseInt(days)]
        );
        req.audit('steam.reset', { detail: { days, affected: rows.length } });
        res.json({ success: true, message: `Reset ${rows.length} account(s).` });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = router;
