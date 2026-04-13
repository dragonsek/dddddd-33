const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const api  = require('../../services/apiClient');
const { safe, embed, ts } = require('../../utils/slashUtil');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('invites')
        .setDescription('Invite code management')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addSubcommand(s => s
            .setName('info')
            .setDescription('Get info about an invite code')
            .addStringOption(o => o.setName('code').setDescription('Invite code').setRequired(true)))
        .addSubcommand(s => s
            .setName('create')
            .setDescription('Create a new invite code')
            .addStringOption(o => o.setName('product_id').setDescription('Product ID').setRequired(true))
            .addStringOption(o => o.setName('type_id').setDescription('Subscription type ID').setRequired(true))
            .addStringOption(o => o.setName('expires_at').setDescription('Expiry date (YYYY-MM-DD)'))
            .addStringOption(o => o.setName('note').setDescription('Internal note')))
        .addSubcommand(s => s
            .setName('revoke')
            .setDescription('Revoke an invite code')
            .addStringOption(o => o.setName('code').setDescription('Invite code').setRequired(true))),

    async execute(interaction) {
        const sub = interaction.options.getSubcommand();
        await interaction.deferReply({ ephemeral: true });

        await safe(interaction, async () => {
            if (sub === 'info') {
                const code = interaction.options.getString('code');
                const res  = await api.invites.info(code);
                const inv  = res.data;
                const e    = embed()
                    .setTitle(`🎟️ Invite: \`${inv.code}\``)
                    .addFields(
                        { name: 'Product',  value: String(inv.product_id || '—'),          inline: true },
                        { name: 'Type',     value: String(inv.subscription_type_id || '—'), inline: true },
                        { name: 'Revoked',  value: inv.is_revoked ? '🔴 Yes' : '🟢 No',   inline: true },
                        { name: 'Used By',  value: inv.used_by ? `\`${inv.used_by}\`` : '—', inline: true },
                        { name: 'Used At',  value: ts(inv.used_at),                        inline: true },
                        { name: 'Expires',  value: ts(inv.expires_at),                     inline: true },
                    );
                return interaction.editReply({ embeds: [e] });
            }

            if (sub === 'create') {
                const body = {
                    product_id:           interaction.options.getString('product_id'),
                    subscription_type_id: interaction.options.getString('type_id'),
                    expires_at:           interaction.options.getString('expires_at'),
                    note:                 interaction.options.getString('note'),
                    created_by:           interaction.user.id,
                };
                const res = await api.invites.create(body);
                return interaction.editReply({ content: `✅ Invite created: \`${res.data.code}\`` });
            }

            if (sub === 'revoke') {
                const code = interaction.options.getString('code');
                await api.invites.revoke(code);
                return interaction.editReply({ content: `🔴 Invite \`${code}\` revoked.` });
            }
        });
    }
};
