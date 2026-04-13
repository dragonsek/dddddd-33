const { EmbedBuilder } = require('discord.js'); module.exports = { name: 'roles', execute(m, args, c, db) {
        if (!m.member.permissions.has('Administrator')) return;
        const rows = db.prepare("SELECT * FROM config WHERE key LIKE 'role_%'").all();
        m.reply({ embeds: [new EmbedBuilder().setTitle('🎭 Saved Roles').setDescription(rows.map(r => `**${r.key.replace('role_', '')}:** <@&${r.value}>`).join('\n') || 'None').setColor('Grey')] });
    }};