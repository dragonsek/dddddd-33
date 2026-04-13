module.exports = { name: 'close', execute(m) {
    if (!m.channel.name.startsWith('ticket-')) return;
    m.reply('💡 Please use the **🔒 Close** button above to properly save the transcript and close the ticket.');
}};