const cron    = require('node-cron');
const db      = require('../../database/db');
const Logger  = require('../../utils/logger');
const branding = require('../../utils/branding');

module.exports = {
    name: 'ready',
    once: true,
    execute(client) {
        Logger.success('Client', `Online as ${client.user.tag}`);

        // ── Daily reset (midnight every day) ──────────────────────────────────
        cron.schedule('0 0 * * *', () => {
            db.prepare("UPDATE staff_points SET daily = 0").run();
            Logger.info('Cron', 'Daily reset complete.');
        });

        // ── Weekly reset (every Sunday midnight) ──────────────────────────────
        cron.schedule('0 0 * * 0', async () => {
            // Grab top 5 BEFORE wipe
            const top5       = db.prepare("SELECT * FROM staff_points ORDER BY weekly DESC LIMIT 5").all();
            const zeroWeekly = db.prepare("SELECT * FROM staff_points WHERE weekly = 0").all();

            const chanRow = db.prepare("SELECT value FROM config WHERE key='var_staffannouncechannel'").get();
            if (chanRow) {
                const ch = client.channels.cache.get(chanRow.value);
                if (ch) {
                    const medals = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];
                    const topDesc = top5.length
                        ? top5.map((r, i) => `${medals[i]} <@${r.userId}> — **${r.weekly.toFixed(2)} pts**`).join('\n')
                        : 'No data this week.';
                    const demoDesc = zeroWeekly.length
                        ? '⚠️ **Possible demotions (0 weekly pts):** ' + zeroWeekly.map(r => `<@${r.userId}>`).join(', ')
                        : '✅ All staff contributed this week — no demotions needed!';

                    const e = branding.createEmbed()
                        .setTitle('🏆 Weekly Staff Top 5')
                        .setDescription('Congrats to this week\'s top contributors!\n\n' + topDesc + '\n\n' + demoDesc)
                        .setColor(0xFFD700);

                    await ch.send({ content: '@here', embeds: [e] }).catch(() => {});
                }
            }

            // Now reset weekly
            db.prepare("UPDATE staff_points SET weekly = 0").run();
            Logger.info('Cron', 'Weekly reset complete — top 5 announced.');
        });
    }
};