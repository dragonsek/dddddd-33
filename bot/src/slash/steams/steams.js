const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const api  = require('../../services/apiClient');
const { safe, embed, ts } = require('../../utils/slashUtil');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('steams')
        .setDescription('Steam account & ban tracker')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addSubcommand(s => s
            .setName('list')
            .setDescription('List all tracked Steam accounts'))
        .addSubcommand(s => s
            .setName('recent')
            .setDescription('View accounts with recent VAC/game bans'))
        .addSubcommand(s => s
            .setName('all_time')
            .setDescription('View all-time ban statistics'))
        .addSubcommand(s => s
            .setName('reset')
            .setDescription('Reset ban ratio counters')),

    async execute(interaction) {
        const sub = interaction.options.getSubcommand();
        await interaction.deferReply({ ephemeral: true });

        await safe(interaction, async () => {
            if (sub === 'list') {
                const res  = await api.steams.list();
                const rows = res.data || [];
                const lines = rows.slice(0, 20).map(s =>
                    `\`${s.steam_id}\` — VAC: \`${s.vac_bans}\` | Game: \`${s.game_bans}\` — User \`${s.user_id}\` — Last check: ${ts(s.last_check)}`
                );
                const e = embed()
                    .setTitle('🎮 Steam Accounts')
                    .setDescription(lines.join('\n') || 'No accounts tracked.');
                return interaction.editReply({ embeds: [e] });
            }

            if (sub === 'recent') {
                const res  = await api.steams.recentBans();
                const rows = res.data || [];
                const lines = rows.slice(0, 20).map(s =>
                    `\`${s.steam_id}\` VAC: ${s.vac_bans} Game: ${s.game_bans} — ${ts(s.last_check)}`
                );
                const e = embed()
                    .setTitle('🔴 Recent VAC/Game Bans')
                    .setDescription(lines.join('\n') || 'No recent bans.');
                return interaction.editReply({ embeds: [e] });
            }

            if (sub === 'all_time') {
                const res  = await api.steams.allTimeBans();
                const data = res.data || {};
                const e    = embed()
                    .setTitle('📊 All-Time Ban Statistics')
                    .addFields(
                        { name: 'Total Accounts',  value: String(data.total   || 0), inline: true },
                        { name: 'VAC Bans',        value: String(data.vac     || 0), inline: true },
                        { name: 'Game Bans',       value: String(data.game    || 0), inline: true },
                        { name: 'Banned Users',    value: String(data.banned  || 0), inline: true },
                    );
                return interaction.editReply({ embeds: [e] });
            }

            if (sub === 'reset') {
                await api.steams.reset();
                return interaction.editReply({ content: '✅ Ban ratio counters reset.' });
            }
        });
    }
};
