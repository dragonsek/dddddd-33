const branding = require('../../utils/branding');

const PAGE_SIZE = 15;

module.exports = {
    name: 'staff',
    execute(m, args, c, db) {
        const sub    = args[0]?.toLowerCase() || 'daily';
        const isAdmin = m.member.permissions.has('Administrator');

        // ── +staff info ───────────────────────────────────────────────────────
        if (sub === 'info') {
            const e = branding.createEmbed()
                .setTitle('📊 Staff Points — How It Works')
                .setDescription([
                    '**Point values per message:**',
                    '> Regular staff channel: **0.2 pts**',
                    '> Ticket channel: **1.0 pts**',
                    '> Bonus category: **1.75 pts**',
                    '> Receiving `+rep`: **+10 pts**',
                    '',
                    '**Resets:**',
                    '> Daily points reset every midnight.',
                    '> Weekly points reset every Sunday midnight.',
                    '> Lifetime points never reset.',
                    '',
                    '`+staff [daily/weekly/lifetime] [page]` — Leaderboard',
                    '`+staff top5 [daily/weekly/lifetime]` — Quick top 5',
                    '`+staff rewards` — Top 5 + possible demotions',
                ].join('\n'));
            return m.reply({ embeds: [e] });
        }

        // ── +staff save (admin) ───────────────────────────────────────────────
        if (sub === 'save') {
            if (!isAdmin) return m.reply({ content: '❌ Admin only.' });
            const staffRoleRows = db.prepare("SELECT * FROM config WHERE key LIKE 'role_%'").all();
            const staffRoleIds  = staffRoleRows.map(r => r.value);
            let count = 0;
            m.guild.members.cache.forEach(member => {
                if (member.user.bot) return;
                const match = staffRoleRows.find(r => member.roles.cache.has(r.value));
                if (!match) return;
                const roleName = match.key.replace('role_', '');
                db.prepare(`
                    INSERT INTO last_seen (userId, lastSeen, staffRole, snapshot)
                    VALUES (?, ?, ?, ?)
                    ON CONFLICT(userId) DO UPDATE SET staffRole = excluded.staffRole
                `).run(member.id, new Date().toLocaleString(), roleName, roleName);
                db.prepare("INSERT OR IGNORE INTO staff_points (userId) VALUES (?)").run(member.id);
                count++;
            });
            return m.reply({ content: `✅ Synced **${count}** staff members.` });
        }

        // ── +staff daily reset / +staff weekly reset (admin) ──────────────────
        if ((sub === 'daily' || sub === 'weekly') && args[1]?.toLowerCase() === 'reset') {
            if (!isAdmin) return m.reply({ content: '❌ Admin only.' });
            db.prepare(`UPDATE staff_points SET ${sub} = 0`).run();
            return m.reply({ content: `✅ **${sub.charAt(0).toUpperCase() + sub.slice(1)}** points have been reset.` });
        }

        // ── +staff set @user [period] [amount] (admin) ────────────────────────
        if (sub === 'set') {
            if (!isAdmin) return m.reply({ content: '❌ Admin only.' });
            const target = m.mentions.members.first();
            const period = args[1]?.toLowerCase();
            const amount = parseFloat(args[2]);
            if (!target || !['daily', 'weekly', 'lifetime'].includes(period) || isNaN(amount))
                return m.reply({ content: '❌ `+staff set @user [daily/weekly/lifetime] [amount]`' });
            db.prepare("INSERT OR IGNORE INTO staff_points (userId) VALUES (?)").run(target.id);
            db.prepare(`UPDATE staff_points SET ${period} = ? WHERE userId = ?`).run(amount, target.id);
            return m.reply({ content: `✅ Set **${period}** to **${amount} pts** for <@${target.id}>.` });
        }

        // ── +staff reset @user [period|all] (admin) ───────────────────────────
        if (sub === 'reset') {
            if (!isAdmin) return m.reply({ content: '❌ Admin only.' });
            const target = m.mentions.members.first();
            const period = args[1]?.toLowerCase();
            if (!target) return m.reply({ content: '❌ `+staff reset @user [daily/weekly/lifetime/all]`' });
            if (period === 'all') {
                db.prepare("UPDATE staff_points SET daily=0, weekly=0, lifetime=0 WHERE userId=?").run(target.id);
                return m.reply({ content: `✅ Reset ALL points for <@${target.id}>.` });
            }
            if (!['daily', 'weekly', 'lifetime'].includes(period))
                return m.reply({ content: '❌ Period must be: `daily`, `weekly`, `lifetime`, or `all`.' });
            db.prepare(`UPDATE staff_points SET ${period} = 0 WHERE userId = ?`).run(target.id);
            return m.reply({ content: `✅ Reset **${period}** points for <@${target.id}>.` });
        }

        // ── +staff top5 [period] ──────────────────────────────────────────────
        if (sub === 'top5') {
            const period = args[1]?.toLowerCase() || 'weekly';
            if (!['daily', 'weekly', 'lifetime'].includes(period))
                return m.reply({ content: '❌ Period: `daily`, `weekly`, or `lifetime`.' });
            const rows   = db.prepare(`SELECT * FROM staff_points ORDER BY ${period} DESC LIMIT 5`).all();
            const medals = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];
            const desc   = rows.length
                ? rows.map((r, i) => `${medals[i]} <@${r.userId}> — **${r[period].toFixed(2)} pts**`).join('\n')
                : 'No data yet.';
            const e = branding.createEmbed()
                .setTitle(`⭐ Top 5 — ${period.toUpperCase()}`)
                .setDescription(desc);
            return m.channel.send({ embeds: [e] });
        }

        // ── +staff rewards ────────────────────────────────────────────────────
        if (sub === 'rewards') {
            const medals = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];
            const makeTop = (period) => {
                const rows = db.prepare(`SELECT * FROM staff_points ORDER BY ${period} DESC LIMIT 5`).all();
                return rows.length
                    ? rows.map((r, i) => `${medals[i]} <@${r.userId}> — **${r[period].toFixed(2)}**`).join('\n')
                    : 'No data.';
            };
            const zeroWeekly = db.prepare("SELECT * FROM staff_points WHERE weekly = 0").all();
            const demoDesc   = zeroWeekly.length
                ? zeroWeekly.map(r => `<@${r.userId}>`).join(', ')
                : 'None — great work everyone! ✅';

            const e = branding.createEmbed()
                .setTitle('🏆 Staff Rewards')
                .addFields(
                    { name: '📊 DAILY',    value: makeTop('daily'),    inline: true },
                    { name: '📊 WEEKLY',   value: makeTop('weekly'),   inline: true },
                    { name: '📊 LIFETIME', value: makeTop('lifetime'), inline: true },
                    { name: '⚠️ Possible Demotions (0 weekly)', value: demoDesc, inline: false }
                );
            return m.channel.send({ embeds: [e] });
        }

        // ── +staff [daily/weekly/lifetime] [page] ─────────────────────────────
        if (['daily', 'weekly', 'lifetime'].includes(sub)) {
            const page   = Math.max(1, parseInt(args[1]) || 1);
            const offset = (page - 1) * PAGE_SIZE;
            const total  = db.prepare("SELECT COUNT(*) as cnt FROM staff_points").get()?.cnt || 0;
            const pages  = Math.max(1, Math.ceil(total / PAGE_SIZE));
            const rows   = db.prepare(`SELECT * FROM staff_points ORDER BY ${sub} DESC LIMIT ${PAGE_SIZE} OFFSET ${offset}`).all();
            const desc   = rows.length
                ? rows.map((r, i) => `**${offset + i + 1}.** <@${r.userId}>: **${r[sub].toFixed(2)}**`).join('\n')
                : 'No data.';
            const e = branding.createEmbed()
                .setTitle(`📈 Leaderboard: ${sub.toUpperCase()} — Page ${page}/${pages}`)
                .setDescription(desc)
                .setFooter({ text: `Terminated.lol • 2026 | ${total} staff total | Page ${page}/${pages}` });
            return m.channel.send({ embeds: [e] });
        }
    }
};