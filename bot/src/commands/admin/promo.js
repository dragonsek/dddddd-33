const branding = require('../../utils/branding');

module.exports = {
    name: 'promote',
    aliases: ['promo', 'demote', 'demo'],
    execute(m, args, c, db) {
        if (!m.member.permissions.has('Administrator')) return;

        const target = m.mentions.users.first();
        if (!target) return m.reply({ content: '❌ Format: `+promo @user [role] [reason]`' });

        const cmdUsed = m.content.slice(c.prefix.length).trim().split(/\s+/)[0].toLowerCase();
        const isDemo  = cmdUsed === 'demo' || cmdUsed === 'demote';
        const action  = isDemo ? 'Demoted' : 'Promoted';
        const role    = args[1] || 'Unknown';
        const reason  = args.slice(2).join(' ') || 'N/A';
        const date    = new Date().toLocaleDateString('en-GB');

        // Save to promo_history
        db.prepare("INSERT INTO promo_history (userId, action, role, reason, date) VALUES (?, ?, ?, ?, ?)")
            .run(target.id, action, role, reason, date);

        // Update last_seen snapshot (old role → new role)
        const seen    = db.prepare("SELECT staffRole FROM last_seen WHERE userId=?").get(target.id);
        const oldRole = seen?.staffRole || 'None';
        db.prepare(`
            INSERT INTO last_seen (userId, lastSeen, staffRole, snapshot)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(userId) DO UPDATE
            SET snapshot = excluded.snapshot, staffRole = excluded.staffRole
        `).run(target.id, new Date().toLocaleString(), role, oldRole);

        const e = branding.createEmbed()
            .setTitle(`📈 Staff ${action}`)
            .setDescription(`<@${target.id}> has been **${action}**.\n**Role:** ${role}\n**Reason:** ${reason}`);
        m.reply({ embeds: [e] });
    }
};