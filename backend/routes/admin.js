const express = require('express');
const pool    = require('../db/pool');
const { requireApiKey } = require('../middleware/auth');
const router  = express.Router();

router.use(requireApiKey);

// GET /v1/admin/stats
router.get('/stats', async (_req, res) => {
    try {
        const queries = [
            pool.query('SELECT COUNT(*) FROM licenses WHERE is_active=TRUE AND is_banned=FALSE'),
            pool.query('SELECT COUNT(*) FROM users'),
            pool.query('SELECT COUNT(*) FROM subscriptions WHERE is_active=TRUE'),
            pool.query("SELECT COUNT(*) FROM sessions WHERE is_revoked=FALSE AND expires_at > NOW()"),
            pool.query('SELECT COUNT(*) FROM licenses WHERE created_at > NOW() - INTERVAL \'24 hours\''),
            pool.query('SELECT COUNT(*) FROM users    WHERE created_at > NOW() - INTERVAL \'24 hours\''),
            pool.query(`SELECT p.name, COUNT(s.id) AS sub_count
                        FROM subscriptions s JOIN products p ON p.id=s.product_id
                        WHERE s.is_active=TRUE GROUP BY p.name ORDER BY sub_count DESC LIMIT 10`),
            pool.query(`SELECT DATE(created_at) AS day, COUNT(*) AS count
                        FROM licenses WHERE created_at > NOW() - INTERVAL '30 days'
                        GROUP BY day ORDER BY day`),
        ];
        const results = await Promise.all(queries);
        res.json({
            success: true,
            data: {
                licenses:             parseInt(results[0].rows[0].count),
                active_licenses:      parseInt(results[0].rows[0].count), // reusing for now
                users:                parseInt(results[1].rows[0].count),
                subscriptions:        parseInt(results[2].rows[0].count),
                sessions:             parseInt(results[3].rows[0].count),
                licenses_today:       parseInt(results[4].rows[0].count),
                users_today:          parseInt(results[5].rows[0].count),
                banned_users:         0, // placeholder
                frozen_subs:          0, // placeholder
                products:             0, // placeholder
                invites:              0, // placeholder
                top_products:         results[6].rows,
                licenses_last_30d:    results[7].rows,
            },
        });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET /v1/admin/audit
router.get('/audit', async (req, res) => {
    try {
        const { action, performed_by, limit = 100, offset = 0 } = req.query;
        const conds = [], vals = [];
        let i = 1;
        if (action)       { conds.push(`action ILIKE $${i++}`);        vals.push(`%${action}%`); }
        if (performed_by) { conds.push(`performed_by = $${i++}`);      vals.push(performed_by); }
        const where = conds.length ? 'WHERE ' + conds.join(' AND ') : '';
        vals.push(parseInt(limit), parseInt(offset));
        const { rows } = await pool.query(
            `SELECT * FROM audit_log ${where} ORDER BY created_at DESC LIMIT $${i} OFFSET $${i+1}`,
            vals
        );
        res.json({ success: true, data: rows });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = router;
