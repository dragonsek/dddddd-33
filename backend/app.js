require('dotenv').config();

const express    = require('express');
const helmet     = require('helmet');
const cors       = require('cors');

const { generalLimiter }   = require('./middleware/rateLimit');
const { auditMiddleware }  = require('./middleware/audit');

// Routes
const authRouter          = require('./routes/auth');
const licensesRouter      = require('./routes/licenses');
const usersRouter         = require('./routes/users');
const productsRouter      = require('./routes/products');
const subscriptionsRouter = require('./routes/subscriptions');
const sessionsRouter      = require('./routes/sessions');
const filesRouter         = require('./routes/files');
const brandsRouter        = require('./routes/brands');
const guildsRouter        = require('./routes/guilds');
const botsRouter          = require('./routes/bots');
const invitesRouter       = require('./routes/invites');
const steamsRouter        = require('./routes/steams');
const accessRouter        = require('./routes/access');
const typesRouter         = require('./routes/types');
const adminRouter         = require('./routes/admin');
const settingsRouter      = require('./routes/settings');


// Webhooks (must use raw body for HMAC — handled inside)
const sellixRouter = require('./webhooks/sellix');

const app = express();

// ─── Security Headers ──────────────────────────────────────────────────────────
app.set('trust proxy', 1);
app.use(helmet({
    contentSecurityPolicy: false,
}));
app.use(cors({
    origin: process.env.CORS_ORIGIN || '*',
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
}));

// ─── Body Parsers ─────────────────────────────────────────────────────────────
// Raw body for Sellix webhook (HMAC needs raw)
app.use('/v1/webhook/sellix', express.raw({ type: 'application/json' }), (req, _res, next) => {
    // Re-parse for convenience (after HMAC was verified using raw)
    if (Buffer.isBuffer(req.body)) {
        try { req.body = JSON.parse(req.body.toString()); } catch { req.body = {}; }
    }
    next();
});

// Body Parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ─── Global Rate Limit + Audit ────────────────────────────────────────────────
app.use(generalLimiter);
app.use(auditMiddleware);

// ─── Health ───────────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => res.json({ status: 'ok', ts: new Date().toISOString() }));

// ─── API Routes ───────────────────────────────────────────────────────────────
const v1 = express.Router();
v1.use('/auth',          authRouter);
v1.use('/licenses',      licensesRouter);
v1.use('/users',         usersRouter);
v1.use('/products',      productsRouter);
v1.use('/subscriptions', subscriptionsRouter);
v1.use('/sessions',      sessionsRouter);
v1.use('/files',         filesRouter);
v1.use('/brands',        brandsRouter);
v1.use('/guilds',        guildsRouter);
v1.use('/bots',          botsRouter);
v1.use('/invites',       invitesRouter);
v1.use('/steams',        steamsRouter);
v1.use('/access',        accessRouter);
v1.use('/types',         typesRouter);
v1.use('/admin',         adminRouter);
v1.use('/settings',      settingsRouter);


app.use('/v1', v1);

// Sellix webhook
app.use('/v1/webhook/sellix', sellixRouter);

// ─── Error Handler ──────────────────────────────────────────────────────────
// (404 is now handled by Next.js in server.js)

app.use((err, _req, res, _next) => {
    console.error('[app] Unhandled error:', err.message);
    res.status(500).json({ success: false, message: 'Internal server error.' });
});

module.exports = app;
