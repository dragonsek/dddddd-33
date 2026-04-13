const branding = require('../../utils/branding');
module.exports = {
    name: 'userinfo',
    aliases: ['whois'],
    execute(m, args, c, db) {
        const t = m.mentions.members.first() || m.guild.members.cache.get(args[0]) || m.member;
        const roles = t.roles.cache.filter(r => r.id !== m.guild.id).map(r => '<@&' + r.id + '>').join(', ') || 'None';
        const e = branding.createEmbed()
            .setAuthor({ name: t.user.tag, iconURL: t.user.displayAvatarURL({ dynamic: true }) })
            .setThumbnail(t.user.displayAvatarURL({ dynamic: true, size: 512 }))
            .addFields(
                { name: '🆔 User ID', value: t.id, inline: true },
                { name: '📅 Account Created', value: t.user.createdAt.toLocaleDateString(), inline: true },
                { name: '📥 Joined Server', value: t.joinedAt.toLocaleDateString(), inline: true },
                { name: '🎭 Roles (' + (t.roles.cache.size - 1) + ')', value: roles, inline: false }
            );
        m.reply({ embeds: [e] });
    }
};