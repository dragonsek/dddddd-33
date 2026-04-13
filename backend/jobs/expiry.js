const cron = require('node-cron');
const pool = require('../db/pool');

// Run every hour — expire old subscriptions and sessions
function startJobs() {
    // Deactivate expired subscriptions
    cron.schedule('0 * * * *', async () => {
        try {
            const { rowCount } = await pool.query(
                `UPDATE subscriptions SET is_active = FALSE
                 WHERE is_active = TRUE
                   AND is_frozen = FALSE
                   AND expires_at IS NOT NULL
                   AND expires_at < NOW()`
            );
            if (rowCount > 0)
                console.log(`[cron] Expired ${rowCount} subscription(s).`);
        } catch (err) {
            console.error('[cron] Subscription expiry error:', err.message);
        }
    });

    // Clean up expired sessions every 6 hours
    cron.schedule('0 */6 * * *', async () => {
        try {
            const { rowCount } = await pool.query(
                `DELETE FROM sessions WHERE expires_at < NOW() - INTERVAL '7 days'`
            );
            if (rowCount > 0)
                console.log(`[cron] Cleaned ${rowCount} old session(s).`);
        } catch (err) {
            console.error('[cron] Session cleanup error:', err.message);
        }
    });

    // Deactivate expired licenses
    cron.schedule('30 * * * *', async () => {
        try {
            const { rowCount } = await pool.query(
                `UPDATE licenses SET is_active = FALSE
                 WHERE is_active = TRUE
                   AND expires_at IS NOT NULL
                   AND expires_at < NOW()`
            );
            if (rowCount > 0)
                console.log(`[cron] Expired ${rowCount} license(s).`);
        } catch (err) {
            console.error('[cron] License expiry error:', err.message);
        }
    });

    console.log('✅ Cron jobs started.');
}

module.exports = { startJobs };
