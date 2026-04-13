const crypto = require('crypto');
const fs     = require('fs');
const path   = require('path');

// ─── AES-256-GCM Encryption ───────────────────────────────────────────────────
const KEY_LEN = 32; // 256 bits
const IV_LEN  = 12; // 96 bits GCM nonce
const TAG_LEN = 16; // 128 bits auth tag

/**
 * Encrypt a buffer with AES-256-GCM
 * @param {Buffer} plaintext
 * @param {Buffer|string} key - 32-byte buffer OR 64-char hex string
 * @returns {{ iv: string, tag: string, ciphertext: string }} all hex-encoded
 */
function encrypt(plaintext, key) {
    const keyBuf = typeof key === 'string' ? Buffer.from(key, 'hex') : key;
    if (keyBuf.length !== KEY_LEN) throw new Error('Key must be 32 bytes');

    const iv     = crypto.randomBytes(IV_LEN);
    const cipher = crypto.createCipheriv('aes-256-gcm', keyBuf, iv);

    const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
    const tag        = cipher.getAuthTag();

    return {
        iv:         iv.toString('hex'),
        tag:        tag.toString('hex'),
        ciphertext: encrypted.toString('hex'),
    };
}

/**
 * Decrypt AES-256-GCM encrypted data
 * @param {{ iv: string, tag: string, ciphertext: string }} enc
 * @param {Buffer|string} key
 * @returns {Buffer}
 */
function decrypt(enc, key) {
    const keyBuf  = typeof key === 'string' ? Buffer.from(key, 'hex') : key;
    const ivBuf   = Buffer.from(enc.iv, 'hex');
    const tagBuf  = Buffer.from(enc.tag, 'hex');
    const ctBuf   = Buffer.from(enc.ciphertext, 'hex');

    const decipher = crypto.createDecipheriv('aes-256-gcm', keyBuf, ivBuf);
    decipher.setAuthTag(tagBuf);

    return Buffer.concat([decipher.update(ctBuf), decipher.final()]);
}

/**
 * Generate a new random AES-256 key (hex)
 */
function generateFileKey() {
    return crypto.randomBytes(KEY_LEN).toString('hex');
}

/**
 * Encrypt a file on disk and return encrypted blob as Buffer
 * @param {string} filePath - absolute path to plaintext file
 * @param {string} hexKey   - 64-char hex AES-256 key
 * @returns {Buffer} encrypted payload (iv[12] + tag[16] + ciphertext)
 */
function encryptFile(filePath, hexKey) {
    const plaintext = fs.readFileSync(filePath);
    const enc       = encrypt(plaintext, hexKey);

    // Pack: iv (12 bytes) + tag (16 bytes) + ciphertext
    return Buffer.concat([
        Buffer.from(enc.iv, 'hex'),
        Buffer.from(enc.tag, 'hex'),
        Buffer.from(enc.ciphertext, 'hex'),
    ]);
}

/**
 * Decrypt a packed payload buffer (as produced by encryptFile)
 * @param {Buffer} payload
 * @param {string} hexKey
 * @returns {Buffer} plaintext
 */
function decryptPayload(payload, hexKey) {
    const iv         = payload.subarray(0, IV_LEN);
    const tag        = payload.subarray(IV_LEN, IV_LEN + TAG_LEN);
    const ciphertext = payload.subarray(IV_LEN + TAG_LEN);

    return decrypt(
        { iv: iv.toString('hex'), tag: tag.toString('hex'), ciphertext: ciphertext.toString('hex') },
        hexKey
    );
}

/**
 * Generate per-session payload key (derived from master key + session token)
 * Loader decrypts using this derived key.
 */
function deriveSessionKey(masterHexKey, sessionToken) {
    return crypto
        .createHmac('sha256', Buffer.from(masterHexKey, 'hex'))
        .update(sessionToken)
        .digest('hex');
}

/**
 * SHA-256 hash of a file (for integrity verification)
 */
function hashFile(filePath) {
    const buf  = fs.readFileSync(filePath);
    return crypto.createHash('sha256').update(buf).digest('hex');
}

module.exports = { encrypt, decrypt, generateFileKey, encryptFile, decryptPayload, deriveSessionKey, hashFile };
