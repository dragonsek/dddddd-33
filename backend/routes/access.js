const express = require('express');
const pool    = require('../db/pool');
const { requireApiKey } = require('../middleware/auth');
const router  = express.Router();

router.use(requireApiKey);

// POST /v1/access/:userId/:productId
router.post('/:userId/:productId', async (req, res) => {
    try {
        const { expires_at, granted_by } = req.body;
        const { rows } = await pool.query(
            `INSERT INTO access_grants (user_id, product_id, granted_by, expires_at)
             VALUES ($1,$2,$3,$4)
             ON CONFLICT (user_id, product_id) DO UPDATE SET expires_at=$4, granted_by=$3
             RETURNING *`,
            [req.params.userId, req.params.productId, granted_by || null, expires_at || null]
        );
        req.audit('access.add', { targetType: 'access', targetId: `${req.params.userId}:${req.params.productId}` });
        res.status(201).json({ success: true, data: rows[0] });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// DELETE /v1/access/:userId/:productId
router.delete('/:userId/:productId', async (req, res) => {
    try {
        await pool.query(
            'DELETE FROM access_grants WHERE user_id=$1 AND product_id=$2',
            [req.params.userId, req.params.productId]
        );
        req.audit('access.remove', { targetType: 'access', targetId: `${req.params.userId}:${req.params.productId}` });
        res.json({ success: true, message: 'Access removed.' });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET /v1/access/:userId — list all access grants for a user
router.get('/:userId', async (req, res) => {
    try {
        const { rows } = await pool.query(
            `SELECT ag.*, p.name AS product_name FROM access_grants ag
             JOIN products p ON p.id=ag.product_id
             WHERE ag.user_id=$1
             ORDER BY ag.granted_at DESC`,
            [req.params.userId]
        );
        res.json({ success: true, data: rows });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = router;
