const branding = require('../../utils/branding');
module.exports = {
    name: 'botinfo',
    execute(m, args, c) {
        let s = Math.floor(c.uptime / 1000);
        let d = Math.floor(s / 86400); s %= 86400;
        let h = Math.floor(s / 3600); s %= 3600;
        let min = Math.floor(s / 60); s %= 60;
        const uptimeStr = d + 'd ' + h + 'h ' + min + 'm ' + s + 's';
        
        const e = branding.createEmbed()
            .setTitle('🤖 Terminated.lol | Enterprise Bot')
            .setThumbnail(c.user.displayAvatarURL())
            .addFields(
                { name: '📊 Status', value: '🟢 Online & Ready', inline: true },
                { name: '⏱️ Uptime', value: uptimeStr, inline: true },
                { name: '📡 Ping', value: Math.round(c.ws.ping) + 'ms', inline: true },
                { name: '👥 Users', value: c.users.cache.size.toString(), inline: true },
                { name: '💬 Channels', value: c.channels.cache.size.toString(), inline: true },
                { name: '🛠️ Version', value: 'Enterprise v2.0', inline: true }
            );
        m.reply({ embeds: [e] });
    }
};