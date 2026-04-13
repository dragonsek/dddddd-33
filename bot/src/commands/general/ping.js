const branding = require('../../utils/branding');
module.exports = {
    name: 'ping',
    execute(m, args, c) {
        const e = branding.createEmbed().setTitle('🏓 Pong!').setDescription('Bot Latency: ' + (Date.now() - m.createdTimestamp) + 'ms\nAPI: ' + Math.round(c.ws.ping) + 'ms');
        m.reply({ embeds: [e] });
    }
};