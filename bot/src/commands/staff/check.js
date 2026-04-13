const branding = require('../../utils/branding');
const { getHighestStaffRole } = require('../../utils/staffUtil');

module.exports = {
    name: 'check',
    execute(m, args, c, db) {
        const target = m.mentions.members.first() || m.guild.members.cache.get(args[0]) || m.member;

        // ── Points ────────────────────────────────────────────────────────────
        const pts = db.prepare("SELECT * FROM staff_points WHERE userId=?").get(target.id)
            || { daily: 0, weekly: 0, lifetime: 0 };

        // ── Rankings ──────────────────────────────────────────────────────────
        const total        = db.prepare("SELECT COUNT(*) as cnt FROM staff_points").get()?.cnt || 1;
        const dailyRank    = (db.prepare("SELECT COUNT(*) as cnt FROM staff_points WHERE daily > ?").get(pts.daily)?.cnt   || 0) + 1;
        const weeklyRank   = (db.prepare("SELECT COUNT(*) as cnt FROM staff_points WHERE weekly > ?").get(pts.weekly)?.cnt  || 0) + 1;
        const lifetimeRank = (db.prepare("SELECT COUNT(*) as cnt FROM staff_points WHERE lifetime > ?").get(pts.lifetime)?.cnt || 0) + 1;

        // ── Warns ─────────────────────────────────────────────────────────────
        const warns = db.prepare("SELECT * FROM warns WHERE userId=? ORDER BY id DESC LIMIT 5").all(target.id);
        const wDesc = warns.length
            ? warns.map(x => `**[${x.id}]** ${x.date} — ${x.reason}`).join('\n')
            : 'None.';

        // ── Promo history ─────────────────────────────────────────────────────
        const history = db.prepare("SELECT * FROM promo_history WHERE userId=? ORDER BY id DESC LIMIT 5").all(target.id);
        const hDesc   = history.length
            ? history.map(x => `**#${x.id}** ${x.action}${x.role ? ' to @' + x.role : ''} — ${x.date}`).join('\n')
            : 'None.';

        // ── Ticket ratings ────────────────────────────────────────────────────
        const ratings   = db.prepare("SELECT * FROM ticket_ratings WHERE staffId=?").all(target.id);
        const avgRating = ratings.length
            ? (ratings.reduce((s, r) => s + r.rating, 0) / ratings.length).toFixed(2)
            : null;
        const ratingStr = avgRating
            ? `⭐ **${avgRating}/5** based on **${ratings.length}** rating${ratings.length !== 1 ? 's' : ''}`
            : 'No ratings yet.';

        // ── Staff role + last seen ────────────────────────────────────────────
        const staffRole = getHighestStaffRole(target, db);
        const seen      = db.prepare("SELECT * FROM last_seen WHERE userId=?").get(target.id);

        const nick        = target.nickname ? `${target.nickname} (${target.user.username})` : target.user.username;
        const roleDisplay = staffRole ? `${staffRole.name} (<@&${staffRole.id}>)` : 'None';
        const snapshot    = seen?.snapshot || 'N/A';
        const lastSeen    = seen?.lastSeen  || 'Never';

        const headerLines = [
            `**User:** ${nick}`,
            `**ID:** ${target.id}`,
            `**Current Staff Role:** ${roleDisplay}`,
            `**Last Snapshot:** ${snapshot}`,
            `**Last Seen:** ${lastSeen}`,
        ].join('\n');

        const ptsLines = [
            `Daily: ${pts.daily.toFixed(2)}`,
            `Weekly: ${pts.weekly.toFixed(2)}`,
            `Lifetime: ${pts.lifetime.toFixed(2)}`,
            '',
            `Daily: Ranked **${dailyRank}** out of **${total}**`,
            `Weekly: Ranked **${weeklyRank}** out of **${total}**`,
            `Lifetime: Ranked **${lifetimeRank}** out of **${total}**`,
        ].join('\n');

        const e = branding.createEmbed()
            .setTitle('Staff Check')
            .setDescription(headerLines)
            .addFields(
                { name: 'Points', value: ptsLines },
                { name: 'Ticket Rating', value: ratingStr },
                { name: 'Warns History (latest 5)', value: wDesc },
                { name: 'Promos/Demos/Changes (latest 5)', value: hDesc }
            )
            .setThumbnail(target.user.displayAvatarURL({ dynamic: true }));

        m.channel.send({ embeds: [e] });
    }
};