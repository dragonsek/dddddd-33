const branding  = require('../../utils/branding');
const { isStaff } = require('../../utils/staffUtil');

// In-memory cooldown: Map<userId, timestamp>
// 5-minute per-giver cooldown (staff-to-staff recognition tool)
const cooldowns = new Map();
const COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes
const POINTS = 10;

module.exports = {
    name: 'rep',
    description: 'Give a staff member +10 rep points. 5 minute cooldown.',
    execute(m, args, c, db) {
        const target = m.mentions.members.first();
        if (!target) return m.reply({ content: '❌ Mention a staff member: `+rep @staffmember`' });
        if (target.id === m.author.id) return m.reply({ content: '❌ You cannot rep yourself.' });

        // Giver must be staff
        if (!isStaff(m.member, db)) {
            return m.reply({ content: '❌ Only staff members can use `+rep`. Members can use `+plusrep` instead!' });
        }

        // Target must be staff
        if (!isStaff(target, db)) {
            return m.reply({ content: `❌ <@${target.id}> is not a staff member.` });
        }

        // 5-minute cooldown check
        const last = cooldowns.get(m.author.id);
        if (last && Date.now() - last < COOLDOWN_MS) {
            const remaining = Math.ceil((COOLDOWN_MS - (Date.now() - last)) / 1000);
            const mins = Math.floor(remaining / 60);
            const secs = remaining % 60;
            return m.reply({
                content: `⏳ You're on cooldown! Try again in **${mins}m ${secs}s**.`
            });
        }
        cooldowns.set(m.author.id, Date.now());

        db.prepare(`
            INSERT INTO staff_points (userId, daily, weekly, lifetime)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(userId) DO UPDATE
            SET daily = daily + ?, weekly = weekly + ?, lifetime = lifetime + ?
        `).run(target.id, POINTS, POINTS, POINTS, POINTS, POINTS, POINTS);

        const e = branding.createEmbed()
            .setTitle('⭐ Rep Given!')
            .setDescription(`<@${m.author.id}> gave **+${POINTS} rep** to <@${target.id}>!\nThanks for appreciating our staff! 🙌`);

        m.channel.send({ embeds: [e] });
    }
};