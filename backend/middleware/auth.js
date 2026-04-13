const jwt      = require('jsonwebtoken');
const crypto   = require('crypto');
const pool     = require('../db/pool');

// ─── API Key Auth ──────────────────────────────────────────────────────────────
/**
 * Requires a valid ADMIN_API_KEY in Authorization header.
 * Used by Discord bot and admin panel.
 * Header: Authorization: Bearer <api_key>
 */
function requireApiKey(req, res, next) {
    const header = req.headers['authorization'] || '';
    const key    = header.startsWith('Bearer ') ? header.slice(7) : null;

    if (!key || key !== process.env.API_KEY) {
        return res.status(401).json({ success: false, message: 'Invalid API key.' });
    }

    req.performer = 'api';
    next();
}

// ─── Session Auth (Loader) ─────────────────────────────────────────────────────
/**
 * Validates a session token sent by the loader.
 * Header: X-Session-Token: <token>
 * Attaches req.session and req.loaderUser to the request.
 */
async function requireSession(req, res, next) {
    const token = req.headers['x-session-token'];
    if (!token) {
        return res.status(401).json({ success: false, message: 'No session token.' });
    }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

    try {
        const { rows } = await pool.query(
            `SELECT s.*, u.discord_id, u.discord_username, u.is_banned, u.ban_reason,
                    l.is_banned AS key_banned, l.ban_reason AS key_ban_reason,
                    l.expires_at AS key_expires_at, l.product_id
             FROM sessions s
             JOIN users    u ON u.id = s.user_id
             LEFT JOIN licenses l ON l.id = s.license_id
             WHERE s.token_hash = $1
               AND s.is_revoked  = FALSE
               AND s.expires_at  > NOW()`,
            [tokenHash]
        );

        if (!rows.length) {
            return res.status(401).json({ success: false, message: 'Session expired or revoked.' });
        }

        const session = rows[0];

        if (session.is_banned) {
            return res.status(403).json({ success: false, message: `Account banned: ${session.ban_reason}` });
        }
        if (session.key_banned) {
            return res.status(403).json({ success: false, message: `License banned: ${session.key_ban_reason}` });
        }

        // HWID check: session HWID must match request HWID
        const reqHwid = req.headers['x-hwid'];
        if (session.hwid && reqHwid && session.hwid !== reqHwid) {
            return res.status(403).json({ success: false, message: 'HWID mismatch.' });
        }

        req.session    = session;
        req.loaderUser = session;
        req.performer  = session.discord_id || `user:${session.user_id}`;
        next();
    } catch (err) {
        console.error('[auth] Session check error:', err.message);
        res.status(500).json({ success: false, message: 'Internal server error.' });
    }
}

// ─── Optional session (for endpoints that work with or without auth) ───────────
async function optionalSession(req, _res, next) {
    try {
        await requireSession(req, { json: () => {} }, next);
    } catch {
        next();
    }
}

module.exports = { requireApiKey, requireSession, optionalSession };
