const crypto = require('crypto');

// ─── License Key Generator ─────────────────────────────────────────────────────
// Format: TERM-XXXX-XXXX-XXXX-XXXX (uppercase alphanumeric, no ambiguous chars)
const CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0,O,1,I

function randomSegment(len = 4) {
    let out = '';
    const buf = crypto.randomBytes(len * 2);
    for (let i = 0; i < len; i++) {
        out += CHARSET[buf[i] % CHARSET.length];
    }
    return out;
}

/**
 * Generate a new license key
 * @param {string} [prefix='TERM'] - Brand prefix (max 6 chars)
 * @returns {string} e.g. "TERM-A3KX-9QMN-B7LP-YZWJ"
 */
function generateKey(prefix = 'TERM') {
    const p = prefix.toUpperCase().slice(0, 6);
    return `${p}-${randomSegment()}-${randomSegment()}-${randomSegment()}-${randomSegment()}`;
}

// ─── Expiry Calculator ─────────────────────────────────────────────────────────
/**
 * Calculate expiry date from duration_days
 * @param {number|null} days - null = lifetime
 * @returns {Date|null}
 */
function calcExpiry(days) {
    if (!days || days <= 0) return null; // lifetime
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d;
}

module.exports = { generateKey, calcExpiry };
