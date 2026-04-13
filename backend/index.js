require('dotenv').config();
const chalk = require('chalk');

const app    = require('./app');
const pool   = require('./db/pool');
const migrate = require('./db/migrate');
const { startJobs } = require('./jobs/expiry');

const PORT = parseInt(process.env.PORT) || 3000;

async function main() {
    // 1. Test DB connection
    try {
        await pool.query('SELECT 1');
        console.log(chalk.green('✅ PostgreSQL connected.'));
    } catch (err) {
        console.error(chalk.red('❌ Cannot connect to PostgreSQL:'), err.message);
        console.error(chalk.yellow('   Make sure PostgreSQL is running and .env is configured.'));
        process.exit(1);
    }

    // 2. Run migrations
    await migrate();

    // 3. Start cron jobs
    startJobs();

    // 4. Start HTTP server
    app.listen(PORT, () => {
        console.log(chalk.bold.red(`
╔══════════════════════════════════════╗
║   Terminated.lol API  v1.0.0         ║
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
