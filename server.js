const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const chalk = require('chalk');

// Ensure environment variables are strictly loaded from the current project dir
process.env.PROJECT_ROOT = __dirname;
console.log(chalk.gray(`[server] Project Root: ${__dirname}`));

const app = require('./backend/app');
const pool = require('./backend/db/pool');
const migrate = require('./backend/db/migrate');
const { startJobs } = require('./backend/jobs/expiry');

const dev = process.env.NODE_ENV !== 'production';
const hostname = 'localhost';
const PORT = parseInt(process.env.PORT || '3000', 10);

// Initialize the Next.js standard wrapper
const nextApp = next({ dev, hostname, port: PORT, dir: __dirname });
const handle = nextApp.getRequestHandler();

async function main() {
    // 1. Test Postgres DB connection
    try {
        await pool.query('SELECT 1');
        console.log(chalk.green('✅ PostgreSQL connected.'));
    } catch (err) {
        console.error(chalk.red('❌ Cannot connect to PostgreSQL:'), err.message);
        console.error(chalk.yellow('   Make sure PostgreSQL is running and .env is configured.'));
        process.exit(1);
    }

    // 2. Run schema migrations
    await migrate();

    // 3. Start DB cron jobs
    startJobs();

    // 4. Initialize Next.js platform
    await nextApp.prepare();

    // ─── Phase B: Express Catch-all ──────────────────────────────────────────
    // Ensure all requests not handled by Express routes fall back to Next.js
    app.use((req, res) => {
        const parsedUrl = parse(req.url, true);
        handle(req, res, parsedUrl);
    });

    // 5. Final Gateway: Split requests between Next.js Internals and Express API/App
    const server = createServer((req, res) => {
        const parsedUrl = parse(req.url, true);
        const { pathname } = parsedUrl;

        // Give Next.js absolute priority over internal/auth/proxy routes to avoid Express body-parser conflicts
        if (
            pathname.startsWith('/_next') || 
            pathname.startsWith('/api/auth') || 
            pathname.startsWith('/api/proxy')
        ) {
            return handle(req, res, parsedUrl);
        }

        // Pass everything else to Express (which handles /v1 API and falls back to Next.js for pages)
        app(req, res);
    });

    // 6. Start the Staff Discord Bot
    try {
        console.log(chalk.cyan('🤖 Initializing Staff Discord Bot...'));
        require('./bot/index');
    } catch (botErr) {
        console.error(chalk.red('❌ Failed to start Discord Bot:'), botErr.message);
    }

    // 7. Start the unified HTTP Server
    server.listen(PORT, (err) => {
        if (err) throw err;
        console.log(chalk.bold.magenta(`
╔══════════════════════════════════════╗
║   Terminated.lol MONOLITH  v1.0.0    ║
║   http://localhost:${PORT}              ║
╚══════════════════════════════════════╝`));
        console.log(chalk.gray(`  ENV: ${process.env.NODE_ENV || 'development'}`));
        console.log(chalk.gray(`  DB:  ${process.env.DB_NAME}@${process.env.DB_HOST}:${process.env.DB_PORT}`));
    });
}

main().catch(err => {
    console.error(chalk.red('Fatal startup error:'), err);
    process.exit(1);
});
