const branding = require('../../utils/branding');
const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
    name: 'panel',
    aliases: ['ticketpanel'],
    execute(m) {
        if (!m.member.permissions.has('Administrator')) return;
        const embed = branding.createEmbed()
            .setTitle('🎫 Terminated.lol Support')
            .setDescription('Need help, have a question, or want to make a purchase?\nClick the button below to open a private ticket with our staff.');
        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId('create_ticket').setLabel('📩 Open Ticket').setStyle(ButtonStyle.Primary)
        );
        m.channel.send({ embeds: [embed], components: [row] });
        m.delete().catch(() => {});
    }
};
