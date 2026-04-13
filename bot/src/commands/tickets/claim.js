const branding = require('../../utils/branding');
module.exports = {
    name: 'claim',
    execute(m) {
        if (!m.channel.name.startsWith('ticket-')) return;
        const e = branding.createEmbed().setTitle('✋ Ticket Claimed').setDescription('This ticket is now being handled by <@' + m.author.id + '>');
        m.channel.send({ embeds: [e] });
    }
};