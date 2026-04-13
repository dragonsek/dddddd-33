const express = require('express');
const crypto  = require('crypto');
const pool    = require('../db/pool');
const { generateKey, calcExpiry } = require('../services/keygen');
const { sendKeyDM }               = require('../services/discord');
const router  = express.Router();

// Sellix sends a HMAC-SHA256 signature in X-Sellix-Signature header
function verifySellixSignature(req) {
    const secret    = process.env.SELLIX_SECRET;
    const signature = req.headers['x-sellix-signature'];
    if (!secret || !signature) return false;

    const expected = crypto
        .createHmac('sha256', secret)
        .update(JSON.stringify(req.body))
        .digest('hex');

    // Constant-time comparison
    const a = Buffer.from(signature, 'hex');
    const b = Buffer.from(expected,  'hex');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
}

router.post('/', express.json(), async (req, res) => {
    // 1. Verify signature
    if (!verifySellixSignature(req)) {
        return res.status(401).json({ error: 'Invalid signature.' });
    }

    const { event, data } = req.body;

    // 2. Only handle paid orders
    if (event !== 'order:paid' && event !== 'subscription:trial:started') {
        return res.status(200).json({ message: 'Event ignored.' });
    }

    try {
        // 3. Extract relevant fields from Sellix order
        // Custom fields you set up in Sellix product:
        //   product_id (your DB product ID)
        //   subscription_type_id
        const productId         = data?.custom_fields?.product_id;
        const subscriptionTypeId = data?.custom_fields?.subscription_type_id;
        const discordId          = data?.custom_fields?.discord_id;     // buyer fills this
        const customerEmail      = data?.customer_email;
        const quantity           = parseInt(data?.quantity) || 1;

        if (!productId) {
            console.warn('[sellix] No product_id in custom_fields:', data?.custom_fields);
            return res.status(200).json({ message: 'Missing product_id — no key generated.' });
        }

        // 4. Get subscription type for expiry
        let duration_days = null;
        let product_name  = '';
        if (subscriptionTypeId) {
            const { rows } = await pool.query(
                'SELECT st.duration_days, p.name FROM subscription_types st JOIN products p ON p.id=st.product_id WHERE st.id=$1',
                [subscriptionTypeId]
            );
            if (rows.length) { duration_days = rows[0].duration_days; product_name = rows[0].name; }
        }
        if (!product_name) {
            const { rows } = await pool.query('SELECT name FROM products WHERE id=$1', [productId]);
            if (rows.length) product_name = rows[0].name;
        }

        // 5. Find or create user
        let userId = null;
        if (discordId) {
            let { rows } = await pool.query('SELECT id FROM users WHERE discord_id=$1', [discordId]);
            if (rows.length) {
                userId = rows[0].id;
            } else {
                const created = await pool.query(
                    'INSERT INTO users (discord_id, email) VALUES ($1,$2) RETURNING id',
                    [discordId, customerEmail || null]
                );
                userId = created.rows[0].id;
            }
        }

        // 6. Generate license key(s)
        const generatedKeys = [];
        for (let n = 0; n < quantity; n++) {
            const key       = generateKey('TERM');
            const expiresAt = calcExpiry(duration_days);
            const { rows }  = await pool.query(
                `INSERT INTO licenses (key, product_id, subscription_type_id, owner_id, expires_at, note)
                 VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
                [key, productId, subscriptionTypeId || null, userId, expiresAt,
                 `Sellix order ${data?.uniqid || ''}`]
            );
            generatedKeys.push(rows[0]);

            // 7. Create subscription entry if user exists
            if (userId) {
                await pool.query(
                    `INSERT INTO subscriptions (user_id, product_id, license_id, expires_at)
                     VALUES ($1,$2,$3,$4)`,
                    [userId, productId, rows[0].id, expiresAt]
                );
            }
        }

        // 8. Send DM to Discord user
        if (discordId && generatedKeys.length > 0) {
            for (const lic of generatedKeys) {
                await sendKeyDM(discordId, {
                    key:     lic.key,
                    product: product_name,
                    expires: lic.expires_at,
                });
            }
        }

        console.log(`[sellix] Generated ${generatedKeys.length} key(s) for product ${productId} → Discord ${discordId}`);
        res.json({ success: true, keys: generatedKeys.map(l => l.key) });
    } catch (err) {
        console.error('[sellix] Webhook error:', err.message);
        res.status(500).json({ error: 'Internal server error.' });
    }
});

module.exports = router;
