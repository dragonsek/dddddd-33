const branding = require('../../utils/branding');
module.exports = {
    name: 'warns',
    execute(m, args, c, db) {
        const t = m.mentions.users.first() || m.author;
        const rows = db.prepare("SELECT * FROM warns WHERE userId=?").all(t.id);
        const desc = rows.length ? rows.map(r => '**ID:' + r.id + '** | ' + r.date + ': ' + r.reason).join('\n') : 'No warnings found.';
        m.reply({ embeds: [branding.createEmbed().setTitle('⚠️ Warnings: ' + t.username).setDescription(desc)] });
    }
};