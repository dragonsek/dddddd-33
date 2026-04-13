const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const api  = require('../../services/apiClient');
const { safe, embed, ts, trunc } = require('../../utils/slashUtil');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('sessions')
        .setDescription('Session management')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addSubcommand(s => s
            .setName('list')
            .setDescription('List active sessions'))
        .addSubcommand(s => s
            .setName('terminate')
            .setDescription('Terminate a session by ID')
            .addStringOption(o => o.setName('id').setDescription('Session ID').setRequired(true))),

    async execute(interaction) {
        const sub = interaction.options.getSubcommand();
        await interaction.deferReply({ ephemeral: true });

        await safe(interaction, async () => {
            if (sub === 'list') {
                const res  = await api.sessions.list();
                const rows = res.data || [];
                const lines = rows.slice(0, 20).map(s =>
                    `\`${s.id}\` — User \`${s.user_id}\` — IP \`${s.ip || '—'}\` — Expires ${ts(s.expires_at)} — ${s.is_revoked ? '🔴 Revoked' : '🟢 Active'}`
                );
                const e = embed()
                    .setTitle('🔐 Active Sessions')
                    .setDescription(lines.join('\n') || 'No sessions found.');
                return interaction.editReply({ embeds: [e] });
            }

            if (sub === 'terminate') {
                const id  = interaction.options.getString('id');
                await api.sessions.terminate(id);
                return interaction.editReply({ content: `✅ Session \`${id}\` terminated.` });
            }
        });
    }
};
