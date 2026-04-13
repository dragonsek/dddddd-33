const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const api  = require('../../services/apiClient');
const { safe, embed } = require('../../utils/slashUtil');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('access')
        .setDescription('Manual product access grants')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addSubcommand(s => s
            .setName('add')
            .setDescription('Grant a user access to a product')
            .addStringOption(o => o.setName('user_id').setDescription('User DB ID').setRequired(true))
            .addStringOption(o => o.setName('product_id').setDescription('Product ID').setRequired(true)))
        .addSubcommand(s => s
            .setName('remove')
            .setDescription('Remove a user\'s access to a product')
            .addStringOption(o => o.setName('user_id').setDescription('User DB ID').setRequired(true))
            .addStringOption(o => o.setName('product_id').setDescription('Product ID').setRequired(true))),

    async execute(interaction) {
        const sub       = interaction.options.getSubcommand();
        const userId    = interaction.options.getString('user_id');
        const productId = interaction.options.getString('product_id');
        await interaction.deferReply({ ephemeral: true });

        await safe(interaction, async () => {
            if (sub === 'add') {
                await api.access.add(userId, productId);
                return interaction.editReply({ content: `✅ Access granted — User \`${userId}\` → Product \`${productId}\`.` });
            }
            if (sub === 'remove') {
                await api.access.remove(userId, productId);
                return interaction.editReply({ content: `🔴 Access removed — User \`${userId}\` ← Product \`${productId}\`.` });
            }
        });
    }
};
