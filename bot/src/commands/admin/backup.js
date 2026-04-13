const branding = require('../../utils/branding');

module.exports = {
    name: 'backup',
    aliases: ['restorebackup'],
    execute(m, args, c, db) {
        if (!m.member.permissions.has('Administrator')) return;

        const cmdUsed = m.content.slice(c.prefix.length).trim().split(/\s+/)[0].toLowerCase();

        // ── +restorebackup — safety notice ───────────────────────────────────
        if (cmdUsed === 'restorebackup') {
            const last = db.prepare("SELECT date FROM channel_backups ORDER BY id DESC LIMIT 1").get();
            const e = branding.createEmbed()
                .setTitle('⚠️ Restore Backup — Safety Notice')
                .setDescription([
                    '**Before attempting a channel restore, please read:**',
                    '',
                    '> • Restoring does **NOT** recreate channels automatically.',
                    '> • Use the saved snapshot to manually recreate the channel structure.',
                    '> • Take a fresh backup first with `+backup` to avoid data loss.',
                    '',
                    `**Last backup taken:** ${last?.date || 'None — run `+backup` first.'}`,
                ].join('\n'));
            return m.reply({ embeds: [e] });
        }

        // ── +backup — snapshot channel structure ─────────────────────────────
        const channels = m.guild.channels.cache
            .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
            .map(ch => ({ id: ch.id, name: ch.name, type: ch.type, parentId: ch.parentId, position: ch.position }));

        db.prepare("INSERT INTO channel_backups (data, date) VALUES (?, ?)").run(
            JSON.stringify(channels),
            new Date().toLocaleString()
        );

        // Keep only last 5 backups
        const all = db.prepare("SELECT id FROM channel_backups ORDER BY id DESC").all();
        if (all.length > 5) all.slice(5).forEach(b => db.prepare("DELETE FROM channel_backups WHERE id=?").run(b.id));

        const e = branding.createEmbed()
            .setTitle('💾 Backup Saved')
            .setDescription(`Snapshot of **${channels.length}** channels saved.\nUse \`+restorebackup\` for restore instructions.`);
        m.reply({ embeds: [e] });
    }
};
