module.exports = {
    name: 'purge',
    execute(m, args) {
        if (!m.member.permissions.has('ManageMessages')) return;
        const amount = Math.min(100, Math.max(1, parseInt(args[0]) || 10));
        m.channel.bulkDelete(amount + 1, true)
            .then(msgs =>
                m.channel.send(`🗑️ Deleted **${msgs.size - 1}** messages.`)
                    .then(msg => setTimeout(() => msg.delete().catch(() => {}), 3000))
            )
            .catch(() => m.reply({ content: '❌ Could not delete messages. They may be older than 14 days.' }));
    }
};
