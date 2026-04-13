const rateLimit = require('express-rate-limit');

// Loader login — 5 attempts per 10 minutes per IP
const loginLimiter = rateLimit({
    windowMs: parseInt(process.env.LOGIN_RATE_WINDOW_MS) || 600_000,
    max:      parseInt(process.env.LOGIN_RATE_MAX)        || 5,
    standardHeaders: true,
    legacyHeaders:   false,
    message: { success: false, message: 'Too many login attempts. Try again in 10 minutes.' },
    skipSuccessfulRequests: true,
});

// General API — 200 req/min
const generalLimiter = rateLimit({
    windowMs: 60_000,
    max: 200,
    standardHeaders: true,
    legacyHeaders:   false,
    message: { success: false, message: 'Rate limit exceeded.' },
});

// Payload download — 10 req/min per IP (prevent mass download)
const payloadLimiter = rateLimit({
    windowMs: 60_000,
    max: 10,
    standardHeaders: true,
    legacyHeaders:   false,
    message: { success: false, message: 'Payload download rate limit exceeded.' },
});

module.exports = { loginLimiter, generalLimiter, payloadLimiter };
