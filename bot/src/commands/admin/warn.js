const branding = require('../../utils/branding');

module.exports = {
    name: 'warn',
    execute(m, args, c, db) {
        if (!m.member.permissions.has('Administrator')) return;

        // ── +warn delete @user [warnId] ───────────────────────────────────────
        if (args[0]?.toLowerCase() === 'delete') {
            const target = m.mentions.users.first();
            const id     = parseInt(args[2] || args[1]);
            if (!target || isNaN(id)) return m.reply({ content: '❌ `+warn delete @user [warnId]`' });
            db.prepare("DELETE FROM warns WHERE id=? AND userId=?").run(id, target.id);
            return m.reply({ content: `🗑️ Warn **#${id}** removed for <@${target.id}>.` });
        }

        // ── +warn @user [reason] ──────────────────────────────────────────────
        const target = m.mentions.users.first();
        if (!target) return m.reply({ content: '❌ `+warn @user [reason]`  or  `+warn delete @user [warnId]`' });
        const reason = args.slice(1).join(' ') || 'No reason specified.';
        db.prepare("INSERT INTO warns (userId, reason, date) VALUES (?, ?, ?)").run(
            target.id, reason, new Date().toLocaleDateString('en-GB')
        );
        const e = branding.createEmbed()
            .setTitle('⚠️ Staff Warned')
            .setDescription(`<@${target.id}> has received a warning.\n**Reason:** ${reason}`);
        m.reply({ embeds: [e] });
    }
};