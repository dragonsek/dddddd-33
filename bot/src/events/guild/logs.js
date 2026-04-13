const branding = require('../../utils/branding');
module.exports = {
    name: 'ready',
    execute(client, db) {
        const log = (title, desc, color = 'Grey') => {
            const logRow = require('../../database/db').prepare("SELECT value FROM config WHERE key='var_logchannel'").get();
            if (!logRow) return;
            const ch = client.channels.cache.get(logRow.value);
            if (ch) ch.send({ embeds: [branding.createEmbed().setTitle(title).setDescription(desc).setColor(color)] });
        };
        client.on('messageDelete', m => {
            if (!m.guild || m.author?.bot) return;
            log('🗑️ Message Deleted', 'Author: <@' + m.author.id + '>\nChannel: <#' + m.channel.id + '>\nContent: ' + (m.content || 'None'), 'Red');
        });
        client.on('messageUpdate', (oldM, newM) => {
            if (!oldM.guild || oldM.author?.bot || oldM.content === newM.content) return;
            log('📝 Message Edited', 'Author: <@' + oldM.author.id + '>\nChannel: <#' + oldM.channel.id + '>\nOld: ' + oldM.content + '\nNew: ' + newM.content, 'Yellow');
        });
        client.on('guildMemberAdd', m => log('📥 Member Joined', '<@' + m.id + '> joined the server.', 'Green'));
        client.on('guildMemberRemove', m => log('📤 Member Left', '<@' + m.id + '> left the server.', 'Orange'));
    }
};