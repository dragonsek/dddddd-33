const express = require('express');
const pool    = require('../db/pool');
const { requireApiKey } = require('../middleware/auth');
const router  = express.Router();

// GET /v1/products — PUBLIC
router.get('/', async (_req, res) => {
    try {
        const { rows } = await pool.query(
            `SELECT p.*, f.original_name AS file_name, f.size_bytes,
                    json_agg(st.*) FILTER (WHERE st.id IS NOT NULL) AS subscription_types
             FROM products p
             LEFT JOIN files f ON f.id = p.file_id
             LEFT JOIN subscription_types st ON st.product_id = p.id
             GROUP BY p.id, f.original_name, f.size_bytes
             ORDER BY p.created_at DESC`
        );
        res.json({ success: true, data: rows });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET /v1/products/:id — PUBLIC
router.get('/:id', async (req, res) => {
    try {
        const { rows } = await pool.query(
            `SELECT p.*, json_agg(st.*) FILTER (WHERE st.id IS NOT NULL) AS subscription_types
             FROM products p
             LEFT JOIN subscription_types st ON st.product_id = p.id
             WHERE p.id::text = $1 OR p.slug = $1
             GROUP BY p.id`,
            [req.params.id]
        );
        if (!rows.length) return res.status(404).json({ success: false, message: 'Product not found.' });
        res.json({ success: true, data: rows[0] });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// Authentication required for administrative actions
router.use(requireApiKey);

// POST /v1/products
router.post('/', async (req, res) => {
    try {
        const { brand_id, name, slug, description, type = 'dll', file_id, version, changelog } = req.body;
        if (!name || !slug) return res.status(400).json({ success: false, message: 'name and slug required.' });
        const { rows } = await pool.query(
            `INSERT INTO products (brand_id, name, slug, description, type, file_id, version, changelog)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
            [brand_id || null, name, slug, description || null, type, file_id || null, version || '1.0.0', changelog || null]
        );
        req.audit('product.create', { targetType: 'product', targetId: rows[0].id });
        res.status(201).json({ success: true, data: rows[0] });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// PATCH /v1/products/:id
router.patch('/:id', async (req, res) => {
    try {
        const { name, slug, description, type, file_id, version, changelog, is_active, detection_status } = req.body;
        const { rows } = await pool.query(
            `UPDATE products SET
                name             = COALESCE($1, name),
                slug             = COALESCE($2, slug),
                description      = COALESCE($3, description),
                type             = COALESCE($4, type),
                file_id          = COALESCE($5, file_id),
                version          = COALESCE($6, version),
                changelog        = COALESCE($7, changelog),
                is_active        = COALESCE($8, is_active),
                detection_status = COALESCE($9, detection_status)
             WHERE id::text = $10 RETURNING *`,
            [name, slug, description, type, file_id, version, changelog, is_active, detection_status, req.params.id]
        );
        if (!rows.length) return res.status(404).json({ success: false, message: 'Product not found.' });
        req.audit('product.update', { targetType: 'product', targetId: req.params.id });
        res.json({ success: true, data: rows[0] });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// DELETE /v1/products/:id
router.delete('/:id', async (req, res) => {
    try {
        await pool.query('DELETE FROM products WHERE id::text = $1', [req.params.id]);
        req.audit('product.delete', { targetType: 'product', targetId: req.params.id });
        res.json({ success: true, message: 'Product deleted.' });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// POST /v1/products/:id/freeze  — freeze all active subscriptions for a product
router.post('/:id/freeze', async (req, res) => {
    try {
        const { rows } = await pool.query(
            `UPDATE subscriptions SET is_frozen = TRUE, frozen_at = NOW()
             WHERE product_id::text = $1 AND is_active = TRUE AND is_frozen = FALSE
             RETURNING id`,
            [req.params.id]
        );
        req.audit('product.freeze', { targetType: 'product', targetId: req.params.id, detail: { affected: rows.length } });
        res.json({ success: true, message: `Frozen ${rows.length} subscription(s).` });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// POST /v1/products/:id/unfreeze
router.post('/:id/unfreeze', async (req, res) => {
    try {
        const { rows } = await pool.query(
            `UPDATE subscriptions SET is_frozen = FALSE, frozen_at = NULL
             WHERE product_id::text = $1 AND is_frozen = TRUE
             RETURNING id`,
            [req.params.id]
        );
        req.audit('product.unfreeze', { targetType: 'product', targetId: req.params.id, detail: { affected: rows.length } });
        res.json({ success: true, message: `Unfrozen ${rows.length} subscription(s).` });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// POST /v1/products/:id/compensate — add N days to all active subscriptions
router.post('/:id/compensate', async (req, res) => {
    try {
        const { days } = req.body;
        if (!days) return res.status(400).json({ success: false, message: 'days required.' });
        const { rows } = await pool.query(
            `UPDATE subscriptions SET
                expires_at = CASE WHEN expires_at IS NOT NULL
                    THEN expires_at + ($1::INT || ' days')::INTERVAL ELSE NULL END
             WHERE product_id::text = $2 AND is_active = TRUE
             RETURNING id`,
            [parseInt(days), req.params.id]
        );
        req.audit('product.compensate', { targetType: 'product', targetId: req.params.id, detail: { days, affected: rows.length } });
        res.json({ success: true, message: `Added ${days} day(s) to ${rows.length} subscription(s).` });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// POST /v1/products/:id/toggle — toggle self-freeze permission
router.post('/:id/toggle', async (req, res) => {
    try {
        const { rows } = await pool.query(
            `UPDATE subscriptions SET freeze_allowed = NOT freeze_allowed
             WHERE product_id::text = $1 AND is_active = TRUE
             RETURNING freeze_allowed`,
            [req.params.id]
        );
        res.json({ success: true, count: rows.length });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = router;
