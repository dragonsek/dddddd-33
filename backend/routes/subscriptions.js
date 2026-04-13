const express = require('express');
const pool    = require('../db/pool');
const { requireApiKey } = require('../middleware/auth');
const router  = express.Router();

router.use(requireApiKey);

// ─── GET /v1/subscriptions ────────────────────────────────────────────────────
router.get('/', async (req, res) => {
    try {
        const { user_id, product_id, is_active, is_frozen, limit = 50, offset = 0 } = req.query;
        const conds = [], vals = [];
        let i = 1;
        if (user_id)    { conds.push(`s.user_id = $${i++}`);    vals.push(user_id); }
        if (product_id) { conds.push(`s.product_id = $${i++}`); vals.push(product_id); }
        if (is_active !== undefined) { conds.push(`s.is_active = $${i++}`); vals.push(is_active === 'true'); }
        if (is_frozen !== undefined) { conds.push(`s.is_frozen = $${i++}`); vals.push(is_frozen === 'true'); }
        const where = conds.length ? 'WHERE ' + conds.join(' AND ') : '';
        vals.push(parseInt(limit), parseInt(offset));
        const { rows } = await pool.query(
            `SELECT s.*, 
                    p.name AS product_name, p.slug AS product_slug, 
                    p.detection_status, p.version, p.type,
                    u.discord_username
             FROM subscriptions s
             JOIN products p ON p.id = s.product_id
             LEFT JOIN users u ON u.id = s.user_id
             ${where}
             ORDER BY s.created_at DESC
             LIMIT $${i} OFFSET $${i+1}`,
            vals
        );

        // Map to structure expected by some components (nesting product)
        const data = rows.map(r => ({
            ...r,
            product: {
                name: r.product_name,
                slug: r.product_slug,
                detection_status: r.detection_status,
                version: r.version,
                type: r.type
            }
        }));

        res.json({ success: true, data });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ─── GET /v1/subscriptions/:id ───────────────────────────────────────────────
router.get('/:id', async (req, res) => {
    try {
        const { rows } = await pool.query(
            `SELECT s.*, p.name AS product_name, p.slug, u.discord_username, u.discord_id
             FROM subscriptions s
             JOIN products p ON p.id = s.product_id
             LEFT JOIN users u ON u.id = s.user_id
             WHERE s.id::text = $1`,
            [req.params.id]
        );
        if (!rows.length) return res.status(404).json({ success: false, message: 'Subscription not found.' });
        res.json({ success: true, data: rows[0] });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ─── POST /v1/subscriptions/:id/freeze ───────────────────────────────────────
router.post('/:id/freeze', async (req, res) => {
    try {
        const { rows: cur } = await pool.query('SELECT * FROM subscriptions WHERE id::text = $1', [req.params.id]);
        if (!cur.length) return res.status(404).json({ success: false, message: 'Subscription not found.' });
        const sub = cur[0];
        if (sub.is_frozen) return res.status(409).json({ success: false, message: 'Already frozen.' });
        if (!sub.is_active) return res.status(409).json({ success: false, message: 'Subscription not active.' });

        // Calculate remaining days and freeze
        let balanceDays = sub.frozen_balance_days || 0;
        if (sub.expires_at) {
            const remaining = (new Date(sub.expires_at) - new Date()) / (1000 * 60 * 60 * 24);
            balanceDays = Math.max(0, remaining);
        }

        const { rows } = await pool.query(
            `UPDATE subscriptions SET is_frozen = TRUE, frozen_at = NOW(), frozen_balance_days = $1
             WHERE id = $2 RETURNING *`,
            [balanceDays, req.params.id]
        );
        req.audit('subscription.freeze', { targetType: 'subscription', targetId: req.params.id });
        res.json({ success: true, data: rows[0] });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ─── POST /v1/subscriptions/:id/unfreeze ─────────────────────────────────────
router.post('/:id/unfreeze', async (req, res) => {
    try {
        const { rows: cur } = await pool.query('SELECT * FROM subscriptions WHERE id::text = $1', [req.params.id]);
        if (!cur.length) return res.status(404).json({ success: false, message: 'Subscription not found.' });
        const sub = cur[0];
        if (!sub.is_frozen) return res.status(409).json({ success: false, message: 'Not frozen.' });

        // Restore remaining days as new expiry
        let newExpiry = null;
        if (sub.frozen_balance_days > 0) {
            newExpiry = new Date();
            newExpiry.setDate(newExpiry.getDate() + Math.ceil(sub.frozen_balance_days));
        }

        const { rows } = await pool.query(
            `UPDATE subscriptions SET
                is_frozen = FALSE, frozen_at = NULL, frozen_balance_days = 0,
                expires_at = COALESCE($1::TIMESTAMPTZ, expires_at)
             WHERE id::text = $2 RETURNING *`,
            [newExpiry, req.params.id]
        );
        req.audit('subscription.unfreeze', { targetType: 'subscription', targetId: req.params.id });
        res.json({ success: true, data: rows[0] });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ─── POST /v1/subscriptions/:id/compensate ───────────────────────────────────
router.post('/:id/compensate', async (req, res) => {
    try {
        const { days } = req.body;
        if (!days || isNaN(days)) return res.status(400).json({ success: false, message: 'days is required.' });

        const { rows } = await pool.query(
            `UPDATE subscriptions SET
                expires_at = CASE
                    WHEN expires_at IS NOT NULL
                    THEN expires_at + ($1::INT || ' days')::INTERVAL
                    ELSE NULL
                END
             WHERE id::text = $2 RETURNING *`,
            [parseInt(days), req.params.id]
        );
        if (!rows.length) return res.status(404).json({ success: false, message: 'Subscription not found.' });
        req.audit('subscription.compensate', { targetType: 'subscription', targetId: req.params.id, detail: { days } });
        res.json({ success: true, data: rows[0], message: `Added ${days} day(s).` });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ─── POST /v1/subscriptions/:id/revoke ───────────────────────────────────────
router.post('/:id/revoke', async (req, res) => {
    try {
        const { rows } = await pool.query(
            `UPDATE subscriptions SET is_active = FALSE WHERE id::text = $1 RETURNING id`,
            [req.params.id]
        );
        if (!rows.length) return res.status(404).json({ success: false, message: 'Subscription not found.' });
        req.audit('subscription.revoke', { targetType: 'subscription', targetId: req.params.id });
        res.json({ success: true, message: 'Subscription revoked.' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ─── POST /v1/subscriptions/:id/toggle-freeze ────────────────────────────────
// Toggle whether user can self-freeze this subscription
router.post('/:id/toggle-freeze', async (req, res) => {
    try {
        const { rows } = await pool.query(
            `UPDATE subscriptions SET freeze_allowed = NOT freeze_allowed WHERE id::text = $1 RETURNING freeze_allowed`,
            [req.params.id]
        );
        if (!rows.length) return res.status(404).json({ success: false, message: 'Subscription not found.' });
        req.audit('subscription.toggle_freeze', { targetType: 'subscription', targetId: req.params.id });
        res.json({ success: true, freeze_allowed: rows[0].freeze_allowed });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

module.exports = router;
