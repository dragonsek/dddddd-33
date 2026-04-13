const branding = require('../../utils/branding');

module.exports = {
    name: 'roster',
    async execute(m, args, c, db) {
        // Ensure member cache is populated
        await m.guild.members.fetch().catch(() => {});

        const roleRows = db.prepare("SELECT * FROM config WHERE key LIKE 'role_%'").all();
        const loas     = db.prepare("SELECT * FROM loa").all();
        const loaMap   = Object.fromEntries(loas.map(l => [l.userId, l]));

        if (roleRows.length === 0) {
            return m.reply({ content: '❌ No staff roles configured. Use `+setup` first.' });
        }

        const fields = [];
        let totalStaff = 0;

        for (const roleRow of roleRows) {
            const roleName = roleRow.key.replace('role_', '');
            const roleId   = roleRow.value;
            const members  = m.guild.members.cache.filter(mem =>
                !mem.user.bot && mem.roles.cache.has(roleId)
            );
            if (members.size === 0) continue;

            totalStaff += members.size;
            const lines = members.map(mem => {
                const loa   = loaMap[mem.id];
                const onLOA = loa && new Date() <= new Date(loa.endDate);
                const seen  = db.prepare("SELECT lastSeen FROM last_seen WHERE userId=?").get(mem.id);
                const tag   = onLOA ? `🏖️ LOA until \`${loa.endDate}\`` : seen ? `Last seen: \`${seen.lastSeen}\`` : '`Never recorded`';
                return `> <@${mem.id}> — ${tag}`;
            }).join('\n');

            // Trim to fit Discord's 1024 char field limit
            fields.push({
                name: `${roleName.charAt(0).toUpperCase() + roleName.slice(1)} (${members.size})`,
                value: lines.length > 1020 ? lines.slice(0, 1017) + '...' : lines,
                inline: false
            });
        }

        if (fields.length === 0) {
            return m.reply({ content: '❌ No staff members found in cache.' });
        }

        const e = branding.createEmbed()
            .setTitle('👮 Terminated.lol — Staff Roster')
            .setDescription(`Active roster as of <t:${Math.floor(Date.now() / 1000)}:F>`)
            .addFields(...fields)
            .setFooter({ text: `Terminated.lol • 2026 | ${totalStaff} staff total` });

        m.channel.send({ embeds: [e] });
    }
};
