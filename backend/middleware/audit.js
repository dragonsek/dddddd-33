const pool = require('../db/pool');

/**
 * Write an audit log entry
 * @param {object} opts
 * @param {string} opts.action      - e.g. 'license.create', 'user.ban'
 * @param {string} [opts.performedBy] - discord ID or 'system'
 * @param {string} [opts.targetType] - 'license', 'user', etc.
 * @param {string} [opts.targetId]
 * @param {object} [opts.detail]
 * @param {string} [opts.ip]
 */
async function audit(opts) {
    try {
        await pool.query(
            `INSERT INTO audit_log (action, performed_by, target_type, target_id, detail, ip)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [
                opts.action,
                opts.performedBy || 'api',
                opts.targetType  || null,
                String(opts.targetId || ''),
                JSON.stringify(opts.detail || {}),
                opts.ip || null,
            ]
        );
    } catch (err) {
        // Never crash the request due to audit failure
        console.error('[audit] Failed to write audit log:', err.message);
    }
}

/**
 * Express middleware — attaches audit helper to req
 */
function auditMiddleware(req, _res, next) {
    req.audit = (action, opts = {}) =>
        audit({
            action,
            performedBy: req.performer || req.headers['x-discord-id'] || 'api',
            ip: req.ip || req.headers['x-forwarded-for'],
            ...opts,
        });
    next();
}

module.exports = { audit, auditMiddleware };
