module.exports = { name: 'removepoints', execute(m, args, c, db) {
        if (!m.member.permissions.has('Administrator')) return;
        const t = m.mentions.users.first(); const pts = parseFloat(args[1]);
        if (!t || isNaN(pts)) return m.reply('❌ Format: `+removepoints @user amount`');
        db.prepare("UPDATE staff_points SET daily=MAX(0, daily-?), weekly=MAX(0, weekly-?), lifetime=MAX(0, lifetime-?) WHERE userId=?").run(pts, pts, pts, t.id);
        m.reply(`✅ Removed ${pts} points from <@${t.id}>`);
    }};