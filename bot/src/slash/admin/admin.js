const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const api  = require('../../services/apiClient');
const { safe, embed, ts, trunc } = require('../../utils/slashUtil');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('admin')
        .setDescription('Admin dashboard & audit log')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addSubcommand(s => s
            .setName('stats')
            .setDescription('View platform statistics'))
        .addSubcommand(s => s
            .setName('audit')
            .setDescription('View audit log')
            .addIntegerOption(o => o.setName('limit').setDescription('Number of entries to show (default 15, max 50)'))),

    async execute(interaction) {
        const sub = interaction.options.getSubcommand();
        await interaction.deferReply({ ephemeral: true });

        await safe(interaction, async () => {
            if (sub === 'stats') {
                const res = await api.admin.stats();
                const d   = res.data || {};
                const e   = embed()
                    .setTitle('📊 Platform Statistics')
                    .addFields(
                        { name: '🔑 Total Licenses',     value: String(d.licenses     || 0), inline: true },
                        { name: '🟢 Active Licenses',    value: String(d.active_licenses  || 0), inline: true },
                        { name: '👤 Total Users',        value: String(d.users         || 0), inline: true },
                        { name: '📦 Products',           value: String(d.products      || 0), inline: true },
                        { name: '📋 Subscriptions',      value: String(d.subscriptions || 0), inline: true },
                        { name: '🔐 Active Sessions',    value: String(d.sessions      || 0), inline: true },
                        { name: '🔴 Banned Users',       value: String(d.banned_users  || 0), inline: true },
                        { name: '🔵 Frozen Subs',        value: String(d.frozen_subs   || 0), inline: true },
                        { name: '🎟️ Active Invites',     value: String(d.invites       || 0), inline: true },
                    );
                return interaction.editReply({ embeds: [e] });
            }

            if (sub === 'audit') {
                const limit = Math.min(interaction.options.getInteger('limit') || 15, 50);
                const res   = await api.admin.audit(limit);
                const rows  = res.data || [];
                const lines = rows.map(a => {
                    const when = ts(a.created_at, 'f');
                    const who  = a.performed_by ? `<@${a.performed_by}>` : '`System`';
                    return `${when} ${who} — \`${a.action}\` on ${a.target_type} \`${a.target_id || '—'}\``;
                });
                const e = embed()
                    .setTitle(`📋 Audit Log (last ${limit})`)
                    .setDescription(lines.join('\n') || 'No entries.');
                return interaction.editReply({ embeds: [e] });
            }
        });
    }
};
