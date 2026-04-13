const branding  = require('../../utils/branding');
const { isStaff } = require('../../utils/staffUtil');

const POINTS     = 5;
const COOLDOWN_H = 24;
const COOLDOWN_MS = COOLDOWN_H * 60 * 60 * 1000;

module.exports = {
    name: 'plusrep',
    aliases: ['+rep'], // in case someone tries the shorthand
    description: 'Give a staff member +5 community rep. 24h cooldown per staff member.',
    execute(m, args, c, db) {
        const target = m.mentions.members.first();
        if (!target) return m.reply({ content: '❌ Mention a staff member: `+plusrep @staffmember`' });
        if (target.id === m.author.id) return m.reply({ content: '❌ You cannot rep yourself.' });

        // Target must be a staff member
        if (!isStaff(target, db)) {
            return m.reply({ content: `❌ <@${target.id}> is not a staff member.` });
        }

        // DB-backed cooldown (survives restarts)
        const row = db.prepare(
            'SELECT lastGiven FROM plusrep_cooldowns WHERE giverId=? AND targetId=?'
        ).get(m.author.id, target.id);

        if (row) {
            const elapsed = Date.now() - new Date(row.lastGiven).getTime();
            if (elapsed < COOLDOWN_MS) {
                const remaining = Math.ceil((COOLDOWN_MS - elapsed) / 1000);
                const h = Math.floor(remaining / 3600);
                const min = Math.floor((remaining % 3600) / 60);
                const s = remaining % 60;
                return m.reply({
                    content: `⏳ You already repped <@${target.id}> recently! Next rep in **${h}h ${min}m ${s}s**.`
                });
            }
        }

        // Upsert cooldown
        db.prepare(`
            INSERT INTO plusrep_cooldowns (giverId, targetId, lastGiven)
            VALUES (?, ?, ?)
            ON CONFLICT(giverId, targetId) DO UPDATE SET lastGiven = excluded.lastGiven
        `).run(m.author.id, target.id, new Date().toISOString());

        // Award points
        db.prepare(`
            INSERT INTO staff_points (userId, daily, weekly, lifetime)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(userId) DO UPDATE
            SET daily = daily + ?, weekly = weekly + ?, lifetime = lifetime + ?
        `).run(target.id, POINTS, POINTS, POINTS, POINTS, POINTS, POINTS);

        const e = branding.createEmbed()
            .setTitle('💖 Community Rep!')
            .setDescription(
                `<@${m.author.id}> gave **+${POINTS} community rep** to <@${target.id}>!\n` +
                `Thanks for appreciating our staff! 🙌\n\n` +
                `*You can rep this staff member again in **${COOLDOWN_H} hours**.*`
            );

        m.channel.send({ embeds: [e] });
    }
};
