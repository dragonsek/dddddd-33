const { EmbedBuilder } = require('discord.js'); module.exports = { name: 'variables', execute(m, args, c, db) {
        if (!m.member.permissions.has('Administrator')) return;
        const rows = db.prepare("SELECT * FROM config WHERE key LIKE 'var_%'").all();
        m.reply({ embeds: [new EmbedBuilder().setTitle('⚙️ Variables').setDescription(rows.map(r => `**${r.key.replace('var_', '')}:** ${r.value}`).join('\n') || 'None').setColor('Grey')] });
    }};