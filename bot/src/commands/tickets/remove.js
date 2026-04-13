const branding = require('../../utils/branding');
module.exports = { name: 'remove', execute(m, args) {
    if (!m.channel.name.startsWith('ticket-')) return;
    const t = m.mentions.users.first();
    if (!t) return m.reply('❌ Please mention a user to remove: `+remove @user`');
    m.channel.permissionOverwrites.create(t.id, { ViewChannel: false });
    m.reply({ embeds: [branding.createEmbed().setDescription('✅ Removed <@' + t.id + '> from the ticket.')] });
}};