const express = require('express');
const crypto  = require('crypto');
const pool    = require('../db/pool');
const { requireApiKey } = require('../middleware/auth');
const router  = express.Router();

router.use(requireApiKey);

// GET /v1/sessions
router.get('/', async (req, res) => {
    try {
        const { user_id, is_revoked = 'false', limit = 50, offset = 0 } = req.query;
        const conds = [`s.expires_at > NOW()`], vals = [];
        let i = 1;
        if (user_id) { conds.push(`s.user_id = $${i++}`); vals.push(user_id); }
        if (is_revoked !== 'all') { conds.push(`s.is_revoked = $${i++}`); vals.push(is_revoked === 'true'); }
        vals.push(parseInt(limit), parseInt(offset));
        const { rows } = await pool.query(
            `SELECT s.id, s.user_id, s.license_id, s.hwid, s.ip, s.created_at, s.expires_at, s.is_revoked,
                    u.discord_username, l.key AS license_key
             FROM sessions s
             LEFT JOIN users    u ON u.id = s.user_id
             LEFT JOIN licenses l ON l.id = s.license_id
             WHERE ${conds.join(' AND ')}
             ORDER BY s.created_at DESC
             LIMIT $${i} OFFSET $${i+1}`,
            vals
        );
        res.json({ success: true, data: rows });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// POST /v1/sessions/:id/terminate
router.post('/:id/terminate', async (req, res) => {
    try {
        const { rows } = await pool.query(
            `UPDATE sessions SET is_revoked = TRUE WHERE id = $1 RETURNING id`,
            [req.params.id]
        );
        if (!rows.length) return res.status(404).json({ success: false, message: 'Session not found.' });
        req.audit('session.terminate', { targetType: 'session', targetId: req.params.id });
        res.json({ success: true, message: 'Session terminated.' });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = router;
