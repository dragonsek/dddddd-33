module.exports = { name: 'rename', execute(m, args) {
    if (!m.channel.name.startsWith('ticket-')) return;
    const name = args.join('-'); if (!name) return m.reply('❌ Provide name.');
    m.channel.setName('ticket-' + name);
    m.react('✅');
}}; 