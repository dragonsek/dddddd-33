const branding = require('../../utils/branding');

module.exports = {
    name: 'rolelog',
    execute(m, args, c, db) {
        if (!m.member.permissions.has('Administrator')) return;

        const sub    = args[0]?.toLowerCase();
        const target = m.mentions.users.first();

        // ── +rolelog delete @user [actionId] ─────────────────────────────────
        if (sub === 'delete') {
            const id = parseInt(args[2] || args[1]);
            if (!target || isNaN(id)) return m.reply({ content: '❌ `+rolelog delete @user [actionId]`' });
            db.prepare("DELETE FROM promo_history WHERE id=? AND userId=?").run(id, target.id);
            return m.reply({ content: `🗑️ Log entry **#${id}** removed for <@${target.id}>.` });
        }

        // ── +rolelog clear @user ──────────────────────────────────────────────
        if (sub === 'clear') {
            if (!target) return m.reply({ content: '❌ `+rolelog clear @user`' });
            db.prepare("DELETE FROM promo_history WHERE userId=?").run(target.id);
            return m.reply({ content: `🗑️ All role logs cleared for <@${target.id}>.` });
        }

        // ── +rolelog promo/demo @user [role] — manual log, no role change ─────
        if (sub === 'promo' || sub === 'demo') {
            if (!target) return m.reply({ content: `❌ \`+rolelog ${sub} @user [role]\`` });
            const role   = args[2] || 'Unknown';
            const action = sub === 'promo' ? 'Promoted' : 'Demoted';
            const date   = new Date().toLocaleDateString('en-GB');
            db.prepare("INSERT INTO promo_history (userId, action, role, reason, date) VALUES (?, ?, ?, ?, ?)")
                .run(target.id, action, role, 'Manual log entry', date);
            return m.reply({ content: `✅ Manual **${action}** log added for <@${target.id}> → **${role}**.` });
        }

        // ── +rolelog @user — view logs ────────────────────────────────────────
        if (target) {
            const logs = db.prepare("SELECT * FROM promo_history WHERE userId=? ORDER BY id DESC LIMIT 10").all(target.id);
            const desc = logs.length
                ? logs.map(x => `**#${x.id}** [${x.date}] ${x.action}${x.role ? ' → ' + x.role : ''} — ${x.reason || 'N/A'}`).join('\n')
                : 'No logs found.';
            const e = branding.createEmbed()
                .setTitle(`📋 Role Logs — ${target.username}`)
                .setDescription(desc);
            return m.reply({ embeds: [e] });
        }

        m.reply({ content: '❌ Usage: `+rolelog [delete/clear/promo/demo] @user [args]`' });
    }
};
