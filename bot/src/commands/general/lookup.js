const branding = require('../../utils/branding');
module.exports = {
    name: 'lookup',
    aliases: ['userinfo', 'whois'],
    execute(m, args, c, db) {
        const t = m.mentions.members.first() || m.guild.members.cache.get(args[0]) || m.member;
        const pts = db.prepare("SELECT * FROM staff_points WHERE userId=?").get(t.id) || { daily:0, weekly:0, lifetime:0 };
        const e = branding.createEmbed()
            .setAuthor({ name: 'User Lookup: ' + t.user.tag, iconURL: t.user.displayAvatarURL() })
            .addFields(
                { name: 'ID', value: t.id, inline: true },
                { name: 'Account Created', value: t.user.createdAt.toDateString(), inline: true },
                { name: 'Joined Server', value: t.joinedAt.toDateString(), inline: true },
                { name: 'Staff Points', value: 'W: ' + pts.weekly.toFixed(2) + ' | L: ' + pts.lifetime.toFixed(2) }
            ).setThumbnail(t.user.displayAvatarURL());
        m.reply({ embeds: [e] });
    }
};