module.exports = { name: 'delwarn', execute(m, args, c, db) {
        if (!m.member.permissions.has('Administrator')) return;
        const id = parseInt(args[1]); const t = m.mentions.users.first();
        if (!t || isNaN(id)) return m.reply('❌ `+delwarn @user WarnID`');
        db.prepare("DELETE FROM warns WHERE id=? AND userId=?").run(id, t.id);
        m.reply(`🗑️ Warn removed.`);
    }};