module.exports = { name: 'addpoints', execute(m, args, c, db) {
        if (!m.member.permissions.has('Administrator')) return;
        const t = m.mentions.users.first(); const pts = parseFloat(args[1]);
        if (!t || isNaN(pts)) return m.reply('❌ Format: `+addpoints @user amount`');
        db.prepare("INSERT INTO staff_points (userId, daily, weekly, lifetime) VALUES (?, ?, ?, ?) ON CONFLICT(userId) DO UPDATE SET daily=daily+?, weekly=weekly+?, lifetime=lifetime+?").run(t.id, pts, pts, pts, pts, pts, pts);
        m.reply(`✅ Added ${pts} points to <@${t.id}>`);
    }};