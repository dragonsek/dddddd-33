const { isStaff } = require('../../utils/staffUtil');

module.exports = {
    name: 'loa',
    execute(m, args, c, db) {
        // Only staff members may set/clear LOA
        if (!isStaff(m.member, db)) {
            return m.reply({ content: '❌ Only staff members can use `+loa`.' });
        }

        if (args[0]?.toLowerCase() === 'return') {
            db.prepare('DELETE FROM loa WHERE userId=?').run(m.author.id);
            return m.reply('✅ Welcome back! LOA removed.');
        }

        if (!args[0]?.match(/^\d{4}-\d{2}-\d{2}$/))
            return m.reply('❌ Format: `+loa YYYY-MM-DD [reason]`');

        const reason = args.slice(1).join(' ') || 'N/A';
        db.prepare(`
            INSERT INTO loa (userId, startDate, endDate, reason)
            VALUES (?, date('now'), ?, ?)
            ON CONFLICT(userId) DO UPDATE
            SET endDate = excluded.endDate, reason = excluded.reason
        `).run(m.author.id, args[0], reason);

        m.reply(`🌴 LOA set until \`${args[0]}\`${reason !== 'N/A' ? ` — *${reason}*` : ''}.`);
    }
};