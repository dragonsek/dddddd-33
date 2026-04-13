const branding = require('../../utils/branding');
module.exports = {
    name: 'announce',
    execute(m, args) {
        if (!m.member.permissions.has('Administrator')) return;
        const ch = m.mentions.channels.first();
        const text = args.slice(1).join(' ');
        if (!ch || !text) return m.reply('❌ Format: +announce #channel text');
        ch.send({ embeds: [branding.createEmbed().setTitle('📢 Announcement').setDescription(text)] });
        m.react('✅');
    }
};