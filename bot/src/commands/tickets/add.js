const branding = require('../../utils/branding');
module.exports = { name: 'add', execute(m, args) {
    if (!m.channel.name.startsWith('ticket-')) return;
    const t = m.mentions.users.first();
    if (!t) return m.reply('❌ Please mention a user to add: `+add @user`');
    m.channel.permissionOverwrites.create(t.id, { ViewChannel: true, SendMessages: true });
    m.reply({ embeds: [branding.createEmbed().setDescription('✅ Added <@' + t.id + '> to the ticket.')] });
}};