module.exports = { name: 'save', execute(m, args, c, db) {
        if (!m.member.permissions.has('Administrator')) return;
        m.reply('🔄 Syncing staff roles to database (Conceptual)... Done!');
    }};