const express = require('express');
const pool    = require('../db/pool');
const { requireApiKey } = require('../middleware/auth');
const router  = express.Router();

router.use(requireApiKey);

// ─── GET /v1/users ────────────────────────────────────────────────────────────
router.get('/', async (req, res) => {
    try {
        const { search, is_banned, limit = 50, offset = 0 } = req.query;
        const conds = [], vals = [];
        let i = 1;
        if (search) {
            conds.push(`(u.discord_username ILIKE $${i} OR u.discord_id = $${i})`);
            vals.push(`%${search}%`); i++;
        }
        if (is_banned !== undefined) { conds.push(`u.is_banned = $${i++}`); vals.push(is_banned === 'true'); }
        const where = conds.length ? 'WHERE ' + conds.join(' AND ') : '';
        vals.push(parseInt(limit), parseInt(offset));
        const { rows } = await pool.query(
            `SELECT u.*, COUNT(l.id) AS license_count
             FROM users u
             LEFT JOIN licenses l ON l.owner_id = u.id
             ${where}
             GROUP BY u.id
             ORDER BY u.created_at DESC
             LIMIT $${i} OFFSET $${i+1}`,
            vals
        );
        res.json({ success: true, data: rows });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ─── GET /v1/users/:id ────────────────────────────────────────────────────────
router.get('/:id', async (req, res) => {
    try {
        // Accept numeric id or discord_id. Discord IDs are 17-19 characters.
        const isDiscord = String(req.params.id).length > 10;
        const { rows } = await pool.query(
            `SELECT u.*,
                    EXISTS(SELECT 1 FROM steam_accounts WHERE user_id = u.id) AS steam_linked,
                    json_agg(DISTINCT l.*) FILTER (WHERE l.id IS NOT NULL) AS licenses,
                    json_agg(DISTINCT s.*) FILTER (WHERE s.id IS NOT NULL) AS subscriptions
             FROM users u
             LEFT JOIN licenses      l ON l.owner_id   = u.id
             LEFT JOIN subscriptions s ON s.user_id    = u.id
             WHERE ${isDiscord ? 'u.discord_id = $1' : 'u.id = $1'}
             GROUP BY u.id`,
            [req.params.id]
        );
        if (!rows.length) return res.status(404).json({ success: false, message: 'User not found.' });
        res.json({ success: true, data: rows[0] });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ─── PATCH /v1/users/:id ─────────────────────────────────────────────────────
router.patch('/:id', async (req, res) => {
    try {
        const { discord_username, email } = req.body;
        const { rows } = await pool.query(
            `UPDATE users SET
                discord_username = COALESCE($1, discord_username),
                email            = COALESCE($2, email)
             WHERE id::text = $3 OR discord_id = $3 RETURNING *`,
            [discord_username, email, req.params.id]
        );
        if (!rows.length) return res.status(404).json({ success: false, message: 'User not found.' });
        req.audit('user.update', { targetType: 'user', targetId: req.params.id });
        res.json({ success: true, data: rows[0] });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ─── POST /v1/users/:id/ban ───────────────────────────────────────────────────
router.post('/:id/ban', async (req, res) => {
    try {
        const { reason = 'No reason given' } = req.body;
        const { rows } = await pool.query(
            `UPDATE users SET is_banned = TRUE, ban_reason = $1 WHERE id::text = $2 OR discord_id = $2 RETURNING discord_id`,
            [reason, req.params.id]
        );
        if (!rows.length) return res.status(404).json({ success: false, message: 'User not found.' });
        // Revoke all active sessions
        await pool.query('UPDATE sessions SET is_revoked = TRUE WHERE user_id::text = $1 OR user_id IN (SELECT id FROM users WHERE discord_id = $1)', [req.params.id]);
        req.audit('user.ban', { targetType: 'user', targetId: req.params.id, detail: { reason } });
        res.json({ success: true, message: 'User banned and sessions revoked.' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ─── POST /v1/users/:id/unban ─────────────────────────────────────────────────
router.post('/:id/unban', async (req, res) => {
    try {
        const { rows } = await pool.query(
            `UPDATE users SET is_banned = FALSE, ban_reason = NULL WHERE id::text = $1 OR discord_id = $1 RETURNING discord_id`,
            [req.params.id]
        );
        if (!rows.length) return res.status(404).json({ success: false, message: 'User not found.' });
        req.audit('user.unban', { targetType: 'user', targetId: req.params.id });
        res.json({ success: true, message: 'User unbanned.' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ─── GET /v1/users/:id/ban-info ───────────────────────────────────────────────
router.get('/:id/ban-info', async (req, res) => {
    try {
        const { rows } = await pool.query(
            `SELECT is_banned, ban_reason FROM users WHERE id::text = $1 OR discord_id = $1`, [req.params.id]
        );
        if (!rows.length) return res.status(404).json({ success: false, message: 'User not found.' });
        res.json({ success: true, data: rows[0] });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ─── POST /v1/users/:id/reset-hwid ───────────────────────────────────────────
router.post('/:id/reset-hwid', async (req, res) => {
    try {
        // Reset HWID on user AND on all their licenses
        await pool.query('UPDATE users SET hwid = NULL WHERE id::text = $1 OR discord_id = $1', [req.params.id]);
        await pool.query('UPDATE licenses SET hwid_lock = NULL WHERE owner_id::text = $1 OR owner_id IN (SELECT id FROM users WHERE discord_id = $1)', [req.params.id]);
        req.audit('user.reset_hwid', { targetType: 'user', targetId: req.params.id });
        res.json({ success: true, message: 'HWID reset for user and all their licenses.' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

module.exports = router;
