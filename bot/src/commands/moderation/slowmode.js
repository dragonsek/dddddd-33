const branding = require('../../utils/branding');
module.exports = {
    name: 'slowmode',
    execute(m, args) {
        if (!m.member.permissions.has('ManageChannels')) return;
        const sec = parseInt(args[0]);
        if (isNaN(sec)) return m.reply('❌ Usage: +slowmode [seconds]');
        m.channel.setRateLimitPerUser(sec);
        m.reply({ embeds: [branding.createEmbed().setTitle('⏳ Slowmode Updated').setDescription('Channel slowmode set to ' + sec + ' seconds.')] });
    }
};