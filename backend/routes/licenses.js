const express = require('express');
const pool    = require('../db/pool');
const { requireApiKey } = require('../middleware/auth');
const { generateKey, calcExpiry } = require('../services/keygen');
const { sendKeyDM } = require('../services/discord');
const router  = express.Router();

// All license routes require API key
router.use(requireApiKey);

// ─── GET /v1/licenses ─────────────────────────────────────────────────────────
router.get('/', async (req, res) => {
    try {
        const { product_id, owner_id, is_active, is_banned, limit = 50, offset = 0 } = req.query;
        const conds = [], vals = [];
        let i = 1;
        if (product_id) { conds.push(`l.product_id = $${i++}`); vals.push(product_id); }
        if (owner_id)   { conds.push(`l.owner_id = $${i++}`);   vals.push(owner_id); }
        if (is_active !== undefined) { conds.push(`l.is_active = $${i++}`); vals.push(is_active === 'true'); }
        if (is_banned !== undefined) { conds.push(`l.is_banned = $${i++}`); vals.push(is_banned === 'true'); }

        const where = conds.length ? 'WHERE ' + conds.join(' AND ') : '';
        vals.push(parseInt(limit), parseInt(offset));

        const { rows } = await pool.query(
            `SELECT l.*, p.name AS product_name, p.slug AS product_slug,
                    u.discord_username, u.discord_id
             FROM licenses l
             LEFT JOIN products p ON p.id = l.product_id
             LEFT JOIN users    u ON u.id = l.owner_id
             ${where}
             ORDER BY l.created_at DESC
             LIMIT $${i} OFFSET $${i+1}`,
            vals
        );
        res.json({ success: true, data: rows });
    } catch (err) {
        console.error('[licenses/list]', err.message);
        res.status(500).json({ success: false, message: err.message });
    }
});

// ─── GET /v1/licenses/:key ────────────────────────────────────────────────────
router.get('/:key', async (req, res) => {
    try {
        const { rows } = await pool.query(
            `SELECT l.*, p.name AS product_name, p.slug,
                    u.discord_username, u.discord_id,
                    st.name AS sub_type_name, st.duration_days
             FROM licenses l
             LEFT JOIN products          p  ON p.id = l.product_id
             LEFT JOIN users             u  ON u.id = l.owner_id
             LEFT JOIN subscription_types st ON st.id = l.subscription_type_id
             WHERE l.key = $1`,
            [req.params.key.trim().toUpperCase()]
        );
        if (!rows.length) return res.status(404).json({ success: false, message: 'License not found.' });
        res.json({ success: true, data: rows[0] });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ─── POST /v1/licenses ─── Generate ──────────────────────────────────────────
router.post('/', async (req, res) => {
    try {
        const {
            product_id, subscription_type_id, owner_discord_id,
            note, quantity = 1, prefix, send_dm = false,
        } = req.body;

        if (!product_id) {
            return res.status(400).json({ success: false, message: 'product_id is required.' });
        }

        // Get sub type for expiry calculation
        let duration_days = null;
        let product_name  = '';
        if (subscription_type_id) {
            const { rows } = await pool.query(
                'SELECT st.*, p.name FROM subscription_types st JOIN products p ON p.id = st.product_id WHERE st.id = $1',
                [subscription_type_id]
            );
            if (rows.length) { duration_days = rows[0].duration_days; product_name = rows[0].name; }
        }
        if (!product_name) {
            const { rows } = await pool.query('SELECT name FROM products WHERE id = $1', [product_id]);
            if (rows.length) product_name = rows[0].name;
        }

        // Resolve owner
        let ownerId = null;
        if (owner_discord_id) {
            const { rows } = await pool.query('SELECT id FROM users WHERE discord_id = $1', [owner_discord_id]);
            if (rows.length) ownerId = rows[0].id;
        }

        const qty = Math.min(parseInt(quantity) || 1, 100); // max 100 at once
        const created = [];

        for (let n = 0; n < qty; n++) {
            const key       = generateKey(prefix || 'TERM');
            const expiresAt = calcExpiry(duration_days);

            const { rows } = await pool.query(
                `INSERT INTO licenses (key, product_id, subscription_type_id, owner_id, note, expires_at)
                 VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
                [key, product_id, subscription_type_id || null, ownerId, note || null, expiresAt]
            );
            created.push(rows[0]);
        }

        // Send DM if requested & single key with owner
        if (send_dm && created.length === 1 && owner_discord_id) {
            await sendKeyDM(owner_discord_id, {
                key:     created[0].key,
                product: product_name,
                expires: created[0].expires_at,
            });
        }

        req.audit('license.generate', { targetType: 'license', targetId: created.map(l => l.id).join(','),
            detail: { quantity: qty, product_id } });

        res.status(201).json({ success: true, data: qty === 1 ? created[0] : created });
    } catch (err) {
        console.error('[licenses/create]', err.message);
        res.status(500).json({ success: false, message: err.message });
    }
});

// ─── PATCH /v1/licenses/:id ── Update ────────────────────────────────────────
router.patch('/:id', async (req, res) => {
    try {
        const { note, expires_at, is_active, hwid_lock } = req.body;
        const { rows } = await pool.query(
            `UPDATE licenses SET
                note       = COALESCE($1, note),
                expires_at = COALESCE($2::TIMESTAMPTZ, expires_at),
                is_active  = COALESCE($3, is_active),
                hwid_lock  = COALESCE($4, hwid_lock)
             WHERE id::text = $5 RETURNING *`,
            [note, expires_at || null, is_active, hwid_lock, req.params.id]
        );
        if (!rows.length) return res.status(404).json({ success: false, message: 'License not found.' });
        req.audit('license.update', { targetType: 'license', targetId: req.params.id });
        res.json({ success: true, data: rows[0] });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ─── POST /v1/licenses/:id/revoke ────────────────────────────────────────────
router.post('/:id/revoke', async (req, res) => {
    try {
        const { rows } = await pool.query(
            `UPDATE licenses SET is_active = FALSE WHERE id::text = $1 RETURNING key`,
            [req.params.id]
        );
        if (!rows.length) return res.status(404).json({ success: false, message: 'License not found.' });
        // Also revoke sessions
        await pool.query('UPDATE sessions SET is_revoked = TRUE WHERE license_id::text = $1', [req.params.id]);
        req.audit('license.revoke', { targetType: 'license', targetId: req.params.id });
        res.json({ success: true, message: `License ${rows[0].key} revoked.` });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ─── POST /v1/licenses/:id/ban ───────────────────────────────────────────────
router.post('/:id/ban', async (req, res) => {
    try {
        const { reason = 'No reason given' } = req.body;
        const { rows } = await pool.query(
            `UPDATE licenses SET is_banned = TRUE, ban_reason = $1 WHERE id::text = $2 RETURNING key`,
            [reason, req.params.id]
        );
        if (!rows.length) return res.status(404).json({ success: false, message: 'License not found.' });
        await pool.query('UPDATE sessions SET is_revoked = TRUE WHERE license_id::text = $1', [req.params.id]);
        req.audit('license.ban', { targetType: 'license', targetId: req.params.id, detail: { reason } });
        res.json({ success: true, message: `License ${rows[0].key} banned.` });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ─── POST /v1/licenses/:id/reset-hwid ────────────────────────────────────────
router.post('/:id/reset-hwid', async (req, res) => {
    try {
        const { rows } = await pool.query(
            `UPDATE licenses SET hwid_lock = NULL WHERE id::text = $1 RETURNING key`,
            [req.params.id]
        );
        if (!rows.length) return res.status(404).json({ success: false, message: 'License not found.' });
        req.audit('license.reset_hwid', { targetType: 'license', targetId: req.params.id });
        res.json({ success: true, message: `HWID reset for ${rows[0].key}.` });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

module.exports = router;
