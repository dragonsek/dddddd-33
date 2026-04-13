const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const api  = require('../../services/apiClient');
const { safe, embed, ts, trunc } = require('../../utils/slashUtil');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('types')
        .setDescription('Subscription type management')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addSubcommand(s => s
            .setName('list')
            .setDescription('List subscription types for a product')
            .addStringOption(o => o.setName('product_id').setDescription('Product ID').setRequired(true)))
        .addSubcommand(s => s
            .setName('get')
            .setDescription('Get a subscription type by ID')
            .addStringOption(o => o.setName('id').setDescription('Type ID').setRequired(true)))
        .addSubcommand(s => s
            .setName('create')
            .setDescription('Create a new subscription type')
            .addStringOption(o => o.setName('product_id').setDescription('Product ID').setRequired(true))
            .addStringOption(o => o.setName('name').setDescription('e.g. "1 Day", "30 Days"').setRequired(true))
            .addIntegerOption(o => o.setName('duration_days').setDescription('Duration in days (0 = lifetime)').setRequired(true))
            .addNumberOption(o => o.setName('price').setDescription('Price (USD)').setRequired(true)))
        .addSubcommand(s => s
            .setName('update')
            .setDescription('Update a subscription type')
            .addStringOption(o => o.setName('id').setDescription('Type ID').setRequired(true))
            .addStringOption(o => o.setName('name').setDescription('New name'))
            .addIntegerOption(o => o.setName('duration_days').setDescription('New duration'))
            .addNumberOption(o => o.setName('price').setDescription('New price')))
        .addSubcommand(s => s
            .setName('delete')
            .setDescription('Delete a subscription type')
            .addStringOption(o => o.setName('id').setDescription('Type ID').setRequired(true))),

    async execute(interaction) {
        const sub = interaction.options.getSubcommand();
        await interaction.deferReply({ ephemeral: true });

        await safe(interaction, async () => {
            if (sub === 'list') {
                const productId = interaction.options.getString('product_id');
                const res       = await api.types.list(productId);
                const rows      = res.data || [];
                const lines     = rows.map(t =>
                    `\`${t.id}\` **${t.name}** — ${t.duration_days === 0 ? 'Lifetime' : t.duration_days + 'd'} — $${t.price}`
                );
                const e = embed()
                    .setTitle(`📋 Subscription Types — Product ${productId}`)
                    .setDescription(lines.join('\n') || 'No types found.');
                return interaction.editReply({ embeds: [e] });
            }

            if (sub === 'get') {
                const id  = interaction.options.getString('id');
                const res = await api.types.info(id);
                const t   = res.data;
                const e   = embed()
                    .setTitle(`📋 Type: ${t.name}`)
                    .addFields(
                        { name: 'ID',           value: String(t.id),                                  inline: true },
                        { name: 'Product',      value: String(t.product_id),                          inline: true },
                        { name: 'Duration',     value: t.duration_days === 0 ? 'Lifetime' : `${t.duration_days} days`, inline: true },
                        { name: 'Price',        value: `$${t.price}`,                                 inline: true },
                        { name: 'Created',      value: ts(t.created_at),                              inline: true },
                    );
                return interaction.editReply({ embeds: [e] });
            }

            if (sub === 'create') {
                const body = {
                    product_id:    interaction.options.getString('product_id'),
                    name:          interaction.options.getString('name'),
                    duration_days: interaction.options.getInteger('duration_days'),
                    price:         interaction.options.getNumber('price'),
                };
                const res = await api.types.create(body);
                return interaction.editReply({ content: `✅ Type **${res.data.name}** created (ID: \`${res.data.id}\`).` });
            }

            if (sub === 'update') {
                const id   = interaction.options.getString('id');
                const body = {};
                const name = interaction.options.getString('name');
                const dur  = interaction.options.getInteger('duration_days');
                const prc  = interaction.options.getNumber('price');
                if (name !== null) body.name          = name;
                if (dur  !== null) body.duration_days = dur;
                if (prc  !== null) body.price         = prc;
                await api.types.update(id, body);
                return interaction.editReply({ content: `✅ Type \`${id}\` updated.` });
            }

            if (sub === 'delete') {
                const id = interaction.options.getString('id');
                await api.types.delete(id);
                return interaction.editReply({ content: `🗑️ Type \`${id}\` deleted.` });
            }
        });
    }
};
