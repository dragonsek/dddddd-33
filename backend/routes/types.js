const express = require('express');
const pool    = require('../db/pool');
const { requireApiKey } = require('../middleware/auth');
const router  = express.Router();

router.use(requireApiKey);

// Subscription Types CRUD
router.get('/', async (req, res) => {
    const { product_id } = req.query;
    const cond = product_id ? 'WHERE st.product_id=$1' : '';
    const vals = product_id ? [product_id] : [];
    const { rows } = await pool.query(
        `SELECT st.*, p.name AS product_name FROM subscription_types st
         LEFT JOIN products p ON p.id=st.product_id ${cond} ORDER BY st.id`,
        vals
    );
    res.json({ success: true, data: rows });
});
router.post('/', async (req, res) => {
    try {
        const { product_id, name, duration_days, price } = req.body;
        if (!product_id || !name) return res.status(400).json({ success: false, message: 'product_id and name required.' });
        const { rows } = await pool.query(
            'INSERT INTO subscription_types (product_id,name,duration_days,price) VALUES ($1,$2,$3,$4) RETURNING *',
            [product_id, name, duration_days || null, price || 0]
        );
        req.audit('type.create', { targetId: rows[0].id });
        res.status(201).json({ success: true, data: rows[0] });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});
router.patch('/:id', async (req, res) => {
    try {
        const { name, duration_days, price } = req.body;
        const { rows } = await pool.query(
            'UPDATE subscription_types SET name=COALESCE($1,name), duration_days=COALESCE($2,duration_days), price=COALESCE($3,price) WHERE id=$4 RETURNING *',
            [name, duration_days, price, req.params.id]
        );
        if (!rows.length) return res.status(404).json({ success: false, message: 'Type not found.' });
        res.json({ success: true, data: rows[0] });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});
router.delete('/:id', async (req, res) => {
    await pool.query('DELETE FROM subscription_types WHERE id=$1', [req.params.id]);
    req.audit('type.delete', { targetId: req.params.id });
    res.json({ success: true, message: 'Type deleted.' });
});

module.exports = router;
