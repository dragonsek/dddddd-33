const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const api  = require('../../services/apiClient');
const { safe, embed, ts, statusBadge } = require('../../utils/slashUtil');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('subscriptions')
        .setDescription('Subscription management')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addSubcommand(s => s
            .setName('list')
            .setDescription('List all subscriptions'))
        .addSubcommand(s => s
            .setName('info')
            .setDescription('Get a subscription by ID')
            .addStringOption(o => o.setName('id').setDescription('Subscription ID').setRequired(true)))
        .addSubcommand(s => s
            .setName('freeze')
            .setDescription('Freeze a subscription')
            .addStringOption(o => o.setName('id').setDescription('Subscription ID').setRequired(true)))
        .addSubcommand(s => s
            .setName('unfreeze')
            .setDescription('Unfreeze a subscription')
            .addStringOption(o => o.setName('id').setDescription('Subscription ID').setRequired(true)))
        .addSubcommand(s => s
            .setName('compensate')
            .setDescription('Add days to a subscription')
            .addStringOption(o => o.setName('id').setDescription('Subscription ID').setRequired(true))
            .addIntegerOption(o => o.setName('days').setDescription('Days to add').setRequired(true)))
        .addSubcommand(s => s
            .setName('revoke')
            .setDescription('Revoke a subscription')
            .addStringOption(o => o.setName('id').setDescription('Subscription ID').setRequired(true)))
        .addSubcommand(s => s
            .setName('claim_role_embed')
            .setDescription('Post a "claim your role" embed in the current channel'))
        .addSubcommand(s => s
            .setName('freeze_embed')
            .setDescription('Post a "freeze your subscription" embed in the current channel')),

    async execute(interaction) {
        const sub = interaction.options.getSubcommand();
        await interaction.deferReply({ ephemeral: sub !== 'claim_role_embed' && sub !== 'freeze_embed' });

        await safe(interaction, async () => {
            if (sub === 'list') {
                const res  = await api.subscriptions.list();
                const rows = res.data || [];
                const lines = rows.slice(0, 20).map(s =>
                    `\`${s.id}\` — ${statusBadge(s)} — <@${s.user_id}> — expires ${ts(s.expires_at)}`
                );
                const e = embed()
                    .setTitle('📋 Subscriptions')
                    .setDescription(lines.join('\n') || 'No subscriptions found.');
                return interaction.editReply({ embeds: [e] });
            }

            if (sub === 'info') {
                const id  = interaction.options.getString('id');
                const res = await api.subscriptions.info(id);
                const s   = res.data;
                const e   = embed()
                    .setTitle(`📋 Subscription \`${s.id}\``)
                    .addFields(
                        { name: 'User',       value: `<@${s.user_id}>`,          inline: true },
                        { name: 'Product',    value: String(s.product_id),        inline: true },
                        { name: 'Status',     value: statusBadge(s),              inline: true },
                        { name: 'Starts',     value: ts(s.starts_at),            inline: true },
                        { name: 'Expires',    value: ts(s.expires_at),           inline: true },
                        { name: 'Frozen',     value: s.is_frozen ? `Yes (${ts(s.frozen_at)})` : 'No', inline: true },
                        { name: 'License ID', value: String(s.license_id || '—'), inline: true },
                    );
                return interaction.editReply({ embeds: [e] });
            }

            if (sub === 'freeze') {
                const id  = interaction.options.getString('id');
                await api.subscriptions.freeze(id);
                return interaction.editReply({ content: `🔵 Subscription \`${id}\` frozen.` });
            }

            if (sub === 'unfreeze') {
                const id  = interaction.options.getString('id');
                await api.subscriptions.unfreeze(id);
                return interaction.editReply({ content: `🟢 Subscription \`${id}\` unfrozen.` });
            }

            if (sub === 'compensate') {
                const id   = interaction.options.getString('id');
                const days = interaction.options.getInteger('days');
                const res  = await api.subscriptions.compensate(id, days);
                return interaction.editReply({ content: `✅ ${res.message}` });
            }

            if (sub === 'revoke') {
                const id  = interaction.options.getString('id');
                await api.subscriptions.revoke(id);
                return interaction.editReply({ content: `🗑️ Subscription \`${id}\` revoked.` });
            }

            if (sub === 'claim_role_embed') {
                const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
                const row = new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setCustomId('sub_claim_role').setLabel('🎖️ Claim My Role').setStyle(ButtonStyle.Primary)
                );
                const e = embed()
                    .setTitle('🎖️ Claim Your Subscriber Role')
                    .setDescription('Have an active subscription? Click below to receive your Discord role automatically.');
                await interaction.channel.send({ embeds: [e], components: [row] });
                return interaction.editReply({ content: '✅ Embed posted.' });
            }

            if (sub === 'freeze_embed') {
                const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
                const row = new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setCustomId('sub_freeze_self').setLabel('🔵 Freeze My Sub').setStyle(ButtonStyle.Primary),
                    new ButtonBuilder().setCustomId('sub_unfreeze_self').setLabel('🟢 Unfreeze My Sub').setStyle(ButtonStyle.Success)
                );
                const e = embed()
                    .setTitle('🔵 Freeze / Unfreeze Your Subscription')
                    .setDescription('Use the buttons below to pause or resume your active subscription.');
                await interaction.channel.send({ embeds: [e], components: [row] });
                return interaction.editReply({ content: '✅ Embed posted.' });
            }
        });
    }
};
