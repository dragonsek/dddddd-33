const express = require('express');
const pool    = require('../db/pool');
const { requireApiKey } = require('../middleware/auth');
const router  = express.Router();

router.use(requireApiKey);

// GET /v1/settings
router.get('/', async (req, res) => {
    try {
        const { rows } = await pool.query('SELECT * FROM settings');
        const settings = {};
        rows.forEach(r => settings[r.key] = r.value);
        res.json({ success: true, data: settings });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// PATCH /v1/settings
// Body: { "key": "value", ... }
router.patch('/', async (req, res) => {
    try {
        const entries = Object.entries(req.body);
        for (const [key, value] of entries) {
            await pool.query(
                `INSERT INTO settings (key, value, updated_at)
                 VALUES ($1, $2, NOW())
                 ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
                [key, String(value)]
            );
        }
        // req.audit is initialized in auditMiddleware
        if (req.audit) {
            req.audit('settings.update', { targetType: 'settings', detail: req.body });
        }
        res.json({ success: true, message: 'Settings updated.' });
    } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = router;
