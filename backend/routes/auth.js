const express  = require('express');
const crypto   = require('crypto');
const bcrypt   = require('bcrypt');
const pool     = require('../db/pool');
const { loginLimiter, payloadLimiter } = require('../middleware/rateLimit');
const { requireSession }               = require('../middleware/auth');
const { encryptFile, deriveSessionKey, hashFile } = require('../services/crypto');
const { generateKey, calcExpiry }      = require('../services/keygen');
const path   = require('path');
const fs     = require('fs');
const router = express.Router();

// ─── POST /v1/auth/login ───────────────────────────────────────────────────────
// Called by the loader on startup. Validates key + HWID, creates session.
router.post('/login', loginLimiter, async (req, res) => {
    const { key, hwid, product_slug } = req.body;
    const ip = req.ip || req.headers['x-forwarded-for'];

    if (!key || !hwid) {
        return res.status(400).json({ success: false, message: 'Key and HWID are required.' });
    }

    try {
        // 1. Find the license
        const { rows: licRows } = await pool.query(
            `SELECT l.*, p.slug AS product_slug, p.name AS product_name,
                    p.detection_status, p.type AS product_type, p.id AS product_id,
                    st.duration_days
             FROM licenses l
             LEFT JOIN products          p  ON p.id = l.product_id
             LEFT JOIN subscription_types st ON st.id = l.subscription_type_id
             WHERE l.key = $1`,
            [key.trim().toUpperCase()]
        );

        if (!licRows.length) {
            return res.status(404).json({ success: false, message: 'Invalid license key.' });
        }

        const lic = licRows[0];

        // 2. Checks
        if (!lic.is_active)  return res.status(403).json({ success: false, message: 'License is inactive.' });
        if (lic.is_banned)   return res.status(403).json({ success: false, message: `License banned: ${lic.ban_reason}` });
        if (lic.expires_at && new Date(lic.expires_at) < new Date()) {
            return res.status(403).json({ success: false, message: 'License has expired.' });
        }

        // 3. HWID binding — bind on first use, lock afterward
        if (!lic.hwid_lock) {
            await pool.query('UPDATE licenses SET hwid_lock = $1 WHERE id = $2', [hwid, lic.id]);
        } else if (lic.hwid_lock !== hwid) {
            return res.status(403).json({ success: false, message: 'HWID mismatch. Contact support to reset.' });
        }

        // 4. Find or create user (by license owner)
        let userId = lic.owner_id;
        if (!userId) {
            // Auto-create anonymous user for key-only login
            const { rows: uRows } = await pool.query(
                `INSERT INTO users (hwid, ip_last, last_login)
                 VALUES ($1, $2, NOW()) RETURNING id`,
                [hwid, ip]
            );
            userId = uRows[0].id;
            await pool.query('UPDATE licenses SET owner_id = $1 WHERE id = $2', [userId, lic.id]);
        } else {
            // Check user ban
            const { rows: uRows } = await pool.query('SELECT * FROM users WHERE id = $1', [userId]);
            if (uRows[0]?.is_banned) {
                return res.status(403).json({ success: false, message: `Account banned: ${uRows[0].ban_reason}` });
            }
            await pool.query('UPDATE users SET hwid = $1, ip_last = $2, last_login = NOW() WHERE id = $3',
                [hwid, ip, userId]);
        }

        // 5. Create session token
        const token     = crypto.randomBytes(48).toString('hex');
        const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24h

        // Revoke previous sessions for this user+license (single session policy)
        await pool.query(
            `UPDATE sessions SET is_revoked = TRUE
             WHERE user_id = $1 AND license_id = $2 AND is_revoked = FALSE`,
            [userId, lic.id]
        );

        await pool.query(
            `INSERT INTO sessions (user_id, license_id, token_hash, hwid, ip, expires_at)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [userId, lic.id, tokenHash, hwid, ip, expiresAt]
        );

        // 6. Increment uses count
        await pool.query('UPDATE licenses SET uses_count = uses_count + 1 WHERE id = $1', [lic.id]);

        // 7. Fetch user's subscriptions for this loader session
        const { rows: subs } = await pool.query(
            `SELECT s.*, p.name, p.slug, p.detection_status, p.type, s.expires_at
             FROM subscriptions s
             JOIN products p ON p.id = s.product_id
             WHERE s.user_id = $1
               AND s.is_active = TRUE
               AND s.is_frozen = FALSE
               AND (s.expires_at IS NULL OR s.expires_at > NOW())`,
            [userId]
        );

        req.audit('auth.login', { targetType: 'license', targetId: lic.id });

        return res.json({
            success: true,
            message: 'Authenticated successfully.',
            session_token: token,
            expires_at: expiresAt.toISOString(),
            user: {
                id: userId,
                hwid,
            },
            license: {
                key: lic.key,
                product: lic.product_name,
                product_slug: lic.product_slug,
                expires_at: lic.expires_at,
            },
            subscriptions: subs.map(s => ({
                product:          s.name,
                slug:             s.slug,
                detection_status: s.detection_status,
                type:             s.type,
                expires_at:       s.expires_at,
            })),
        });
    } catch (err) {
        console.error('[auth/login]', err.message);
        res.status(500).json({ success: false, message: 'Internal server error.' });
    }
});

// ─── POST /v1/auth/register ──────────────────────────────────────────────────
// Create a new account with username and password.
router.post('/register', async (req, res) => {
    const { username, password, hwid } = req.body;
    const ip = req.ip || req.headers['x-forwarded-for'];

    if (!username || !password || !hwid) {
        return res.status(400).json({ success: false, message: 'Username, password and HWID required.' });
    }

    try {
        // Check if username exists
        const { rows: existing } = await pool.query('SELECT id FROM users WHERE username = $1', [username]);
        if (existing.length) {
            return res.status(409).json({ success: false, message: 'Username is already taken.' });
        }

        const passwordHash = await bcrypt.hash(password, 10);

        const { rows } = await pool.query(
            `INSERT INTO users (username, password_hash, hwid, ip_last, last_login)
             VALUES ($1, $2, $3, $4, NOW()) RETURNING id`,
            [username, passwordHash, hwid, ip]
        );

        req.audit('auth.register', { targetType: 'user', targetId: rows[0].id });
        res.status(201).json({ success: true, message: 'Account created. You can now login.' });
    } catch (err) {
        console.error('[auth/register]', err.message);
        res.status(500).json({ success: false, message: 'Internal server error.' });
    }
});

// ─── POST /v1/auth/user-login ─────────────────────────────────────────────────
// Login using username and password.
router.post('/user-login', loginLimiter, async (req, res) => {
    const { username, password, hwid } = req.body;
    const ip = req.ip || req.headers['x-forwarded-for'];

    if (!username || !password || !hwid) {
        return res.status(400).json({ success: false, message: 'Username, password and HWID required.' });
    }

    try {
        const { rows } = await pool.query('SELECT * FROM users WHERE username = $1', [username]);
        if (!rows.length) {
            return res.status(401).json({ success: false, message: 'Invalid credentials.' });
        }

        const user = rows[0];
        if (user.is_banned) {
            return res.status(403).json({ success: false, message: `Account banned: ${user.ban_reason}` });
        }

        const match = await bcrypt.compare(password, user.password_hash);
        if (!match) {
            return res.status(401).json({ success: false, message: 'Invalid credentials.' });
        }

        // HWID lock check
        if (user.hwid && user.hwid !== hwid) {
             return res.status(403).json({ success: false, message: 'HWID mismatch.' });
        }

        // Update user
        await pool.query('UPDATE users SET hwid = $1, ip_last = $2, last_login = NOW() WHERE id = $3',
            [hwid, ip, user.id]);

        // Create session
        const token     = crypto.randomBytes(48).toString('hex');
        const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24h

        await pool.query(
            `INSERT INTO sessions (user_id, token_hash, hwid, ip, expires_at)
             VALUES ($1, $2, $3, $4, $5)`,
            [user.id, tokenHash, hwid, ip, expiresAt]
        );

        // Fetch subscriptions
        const { rows: subs } = await pool.query(
            `SELECT s.*, p.name, p.slug, p.detection_status, p.type, s.expires_at
             FROM subscriptions s
             JOIN products p ON p.id = s.product_id
             WHERE s.user_id = $1
               AND s.is_active = TRUE
               AND s.is_frozen = FALSE
               AND (s.expires_at IS NULL OR s.expires_at > NOW())`,
            [user.id]
        );

        res.json({
            success: true,
            message: 'Logged in successfully.',
            session_token: token,
            expires_at: expiresAt.toISOString(),
            user: {
                id: user.id,
                username: user.username,
                hwid,
            },
            subscriptions: subs.map(s => ({
                id:                s.product_id,
                product:          s.name,
                slug:             s.slug,
                detection_status: s.detection_status,
                type:             s.type,
                expires_at:       s.expires_at,
            })),
        });
    } catch (err) {
        console.error('[auth/user-login]', err.message);
        res.status(500).json({ success: false, message: 'Internal server error.' });
    }
});

// ─── POST /v1/auth/redeem ─────────────────────────────────────────────────────
// Redeem a license key to the current user.
router.post('/redeem', requireSession, async (req, res) => {
    const { key } = req.body;
    if (!key) return res.status(400).json({ success: false, message: 'Key required.' });

    try {
        // 1. Find license
        const { rows: lRows } = await pool.query(
            `SELECT l.*, p.name AS product_name FROM licenses l
             LEFT JOIN products p ON p.id = l.product_id
             WHERE l.key = $1`, [key.trim().toUpperCase()]
        );
        if (!lRows.length) return res.status(404).json({ success: false, message: 'Invalid key.' });

        const lic = lRows[0];
        if (!lic.is_active) return res.status(403).json({ success: false, message: 'Key is inactive.' });
        if (lic.is_banned) return res.status(403).json({ success: false, message: 'Key is banned.' });
        if (lic.owner_id) return res.status(409).json({ success: false, message: 'Key already redeemed.' });

        // 2. Bind license to user
        await pool.query('UPDATE licenses SET owner_id = $1 WHERE id = $2', [req.session.user_id, lic.id]);

        // 3. Create/Update subscription
        // Check if user already has a subscription for this product
        const { rows: existingSync } = await pool.query(
            'SELECT * FROM subscriptions WHERE user_id = $1 AND product_id = $2',
            [req.session.user_id, lic.product_id]
        );

        if (existingSync.length) {
            // Extend existing
            const sub = existingSync[0];
            let newExpiry = sub.expires_at ? new Date(sub.expires_at) : (lic.expires_at ? new Date() : null);
            
            // Add license duration logic here if needed. 
            // For now, let's just use the license's expiry or add its duration.
            // Simplified: Use license expiry if it's set.
            await pool.query(
                `UPDATE subscriptions SET expires_at = $1, is_active = TRUE
                 WHERE id = $2`,
                [lic.expires_at, sub.id]
            );
        } else {
            // New subscription
            await pool.query(
                `INSERT INTO subscriptions (user_id, product_id, license_id, expires_at)
                 VALUES ($1, $2, $3, $4)`,
                [req.session.user_id, lic.product_id, lic.id, lic.expires_at]
            );
        }

        req.audit('auth.redeem', { targetType: 'license', targetId: lic.id });
        res.json({ success: true, message: `Successfully redeemed: ${lic.product_name}` });
    } catch (err) {
        console.error('[auth/redeem]', err.message);
        res.status(500).json({ success: false, message: 'Internal server error.' });
    }
});

// ─── GET /v1/auth/session ─────────────────────────────────────────────────────
// Loader heartbeat / session check
router.get('/session', requireSession, (req, res) => {
    res.json({
        success: true,
        user_id:    req.session.user_id,
        license_id: req.session.license_id,
        hwid:       req.session.hwid,
        expires_at: req.session.expires_at,
    });
});

// ─── POST /v1/auth/logout ─────────────────────────────────────────────────────
router.post('/logout', requireSession, async (req, res) => {
    try {
        const tokenHash = crypto.createHash('sha256')
            .update(req.headers['x-session-token'])
            .digest('hex');

        await pool.query('UPDATE sessions SET is_revoked = TRUE WHERE token_hash = $1', [tokenHash]);
        req.audit('auth.logout', { targetType: 'session', targetId: req.session.id });

        res.json({ success: true, message: 'Logged out.' });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Internal server error.' });
    }
});

// ─── GET /v1/auth/payload/:productId ─────────────────────────────────────────
// Download encrypted payload for a product (loader after login)
router.get('/payload/:productId', payloadLimiter, requireSession, async (req, res) => {
    try {
        const { productId } = req.params;

        // Check if user has access to this product
        const { rows: sub } = await pool.query(
            `SELECT s.id FROM subscriptions s
             WHERE s.user_id   = $1
               AND s.product_id = $2
               AND s.is_active  = TRUE
               AND s.is_frozen  = FALSE
               AND (s.expires_at IS NULL OR s.expires_at > NOW())
             LIMIT 1`,
            [req.session.user_id, productId]
        );

        // Also check direct access grants
        const { rows: grant } = await pool.query(
            `SELECT id FROM access_grants
             WHERE user_id = $1 AND product_id = $2
               AND (expires_at IS NULL OR expires_at > NOW())
             LIMIT 1`,
            [req.session.user_id, productId]
        );

        if (!sub.length && !grant.length) {
            return res.status(403).json({ success: false, message: 'No active subscription for this product.' });
        }

        // Get product + file info
        const { rows: pRows } = await pool.query(
            `SELECT p.*, f.path, f.encryption_key, f.sha256, f.size_bytes
             FROM products p
             LEFT JOIN files f ON f.id = p.file_id
             WHERE p.id = $1 AND p.is_active = TRUE`,
            [productId]
        );

        if (!pRows.length) {
            return res.status(404).json({ success: false, message: 'Product not found.' });
        }

        const product = pRows[0];
        if (!product.path || !fs.existsSync(product.path)) {
            return res.status(404).json({ success: false, message: 'Payload not available.' });
        }

        // Derive a per-session AES key: HMAC(master_key, session_token)
        const sessionToken = req.headers['x-session-token'];
        const sessionKey   = deriveSessionKey(process.env.PAYLOAD_MASTER_KEY, sessionToken);

        // Encrypt the file with the session key
        const encryptedBuf = encryptFile(product.path, sessionKey);

        req.audit('payload.download', { targetType: 'product', targetId: productId });

        res.setHeader('Content-Type', 'application/octet-stream');
        res.setHeader('X-Session-Key', sessionKey);         // Loader needs this to decrypt
        res.setHeader('X-Payload-Hash', product.sha256 || '');
        res.setHeader('X-Product-Type', product.type);
        res.send(encryptedBuf);
    } catch (err) {
        console.error('[auth/payload]', err.message);
        res.status(500).json({ success: false, message: 'Internal server error.' });
    }
});

module.exports = router;
