const express = require('express');
const crypto  = require('crypto');
const pool    = require('../db/pool');
const { requireApiKey } = require('../middleware/auth');
const router  = express.Router();

router.use(requireApiKey);

// GET /v1/invites
router.get('/', async (req, res) => {
    try {
        const { rows } = await pool.query(
            `SELECT i.*, u.discord_username AS creator_name, ub.discord_username AS used_by_name,
                    p.name AS product_name, st.name AS sub_type_name
             FROM invites i
             LEFT JOIN users u   ON u.id  = i.created_by
             LEFT JOIN users ub  ON ub.id = i.used_by
             LEFT JOIN products p ON p.id = i.product_id
             LEFT JOIN subscription_types st ON st.id = i.subscription_type_id
             ORDER BY i.created_at DESC`
        );
        res.json({ success: true, data: rows });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET /v1/invites/:code
router.get('/:code', async (req, res) => {
    try {
        const { rows } = await pool.query(
            `SELECT i.*, p.name AS product_name, st.name AS sub_type_name
             FROM invites i
             LEFT JOIN products p ON p.id = i.product_id
             LEFT JOIN subscription_types st ON st.id = i.subscription_type_id
             WHERE i.code = $1`,
            [req.params.code.toUpperCase()]
        );
        if (!rows.length) return res.status(404).json({ success: false, message: 'Invite not found.' });
        res.json({ success: true, data: rows[0] });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// POST /v1/invites
router.post('/', async (req, res) => {
    try {
        const { created_by, product_id, subscription_type_id, expires_at } = req.body;
        const code = crypto.randomBytes(6).toString('hex').toUpperCase();
        const { rows } = await pool.query(
            `INSERT INTO invites (code, created_by, product_id, subscription_type_id, expires_at)
             VALUES ($1, $2, $3, $4, $5) RETURNING *`,
            [code, created_by || null, product_id || null, subscription_type_id || null, expires_at || null]
        );
        req.audit('invite.create', { targetType: 'invite', targetId: code });
        res.status(201).json({ success: true, data: rows[0] });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// POST /v1/invites/:code/revoke
router.post('/:code/revoke', async (req, res) => {
    try {
        const { rows } = await pool.query(
            `UPDATE invites SET is_revoked = TRUE WHERE code = $1 AND is_revoked = FALSE RETURNING code`,
            [req.params.code.toUpperCase()]
        );
        if (!rows.length) return res.status(404).json({ success: false, message: 'Invite not found or already revoked.' });
        req.audit('invite.revoke', { targetType: 'invite', targetId: req.params.code });
        res.json({ success: true, message: 'Invite revoked.' });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = router;
