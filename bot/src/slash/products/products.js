const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const api  = require('../../services/apiClient');
const { safe, embed, ts, trunc, statusBadge } = require('../../utils/slashUtil');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('products')
        .setDescription('Product management')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addSubcommand(s => s
            .setName('list')
            .setDescription('List all products'))
        .addSubcommand(s => s
            .setName('get')
            .setDescription('Get a product by ID or slug')
            .addStringOption(o => o.setName('id').setDescription('Product ID or slug').setRequired(true)))
        .addSubcommand(s => s
            .setName('create')
            .setDescription('Create a new product')
            .addStringOption(o => o.setName('name').setDescription('Product name').setRequired(true))
            .addStringOption(o => o.setName('slug').setDescription('URL slug').setRequired(true))
            .addStringOption(o => o.setName('type').setDescription('dll / exe / other'))
            .addStringOption(o => o.setName('description').setDescription('Description')))
        .addSubcommand(s => s
            .setName('update')
            .setDescription('Update a product')
            .addStringOption(o => o.setName('id').setDescription('Product ID').setRequired(true))
            .addStringOption(o => o.setName('name').setDescription('New name'))
            .addStringOption(o => o.setName('version').setDescription('New version'))
            .addStringOption(o => o.setName('detection_status').setDescription('undetected / detected / testing'))
            .addBooleanOption(o => o.setName('active').setDescription('Enable/disable product')))
        .addSubcommand(s => s
            .setName('delete')
            .setDescription('Delete a product permanently')
            .addStringOption(o => o.setName('id').setDescription('Product ID').setRequired(true)))
        .addSubcommand(s => s
            .setName('freeze')
            .setDescription('Freeze all subscriptions for a product')
            .addStringOption(o => o.setName('id').setDescription('Product ID').setRequired(true)))
        .addSubcommand(s => s
            .setName('unfreeze')
            .setDescription('Unfreeze all subscriptions for a product')
            .addStringOption(o => o.setName('id').setDescription('Product ID').setRequired(true)))
        .addSubcommand(s => s
            .setName('compensate')
            .setDescription('Add compensation days to all active subscriptions')
            .addStringOption(o => o.setName('id').setDescription('Product ID').setRequired(true))
            .addIntegerOption(o => o.setName('days').setDescription('Days to add').setRequired(true)))
        .addSubcommand(s => s
            .setName('toggle')
            .setDescription('Toggle self-freeze permission on all active subscriptions')
            .addStringOption(o => o.setName('id').setDescription('Product ID').setRequired(true))),

    async execute(interaction) {
        const sub = interaction.options.getSubcommand();
        await interaction.deferReply({ ephemeral: sub !== 'list' && sub !== 'get' });

        await safe(interaction, async () => {
            if (sub === 'list') {
                const res = await api.products.list();
                const rows = res.data || [];
                const lines = rows.map(p => {
                    const status = p.is_active ? '✅' : '🚫';
                    const det    = p.detection_status || 'unknown';
                    return `${status} **${p.name}** (\`${p.slug}\`) — v${p.version || '?'} — ${det}`;
                });
                const e = embed()
                    .setTitle('📦 Products')
                    .setDescription(lines.join('\n') || 'No products.');
                return interaction.editReply({ embeds: [e] });
            }

            if (sub === 'get') {
                const id  = interaction.options.getString('id');
                const res = await api.products.info(id);
                const p   = res.data;
                const e   = embed()
                    .setTitle(`📦 ${p.name}`)
                    .addFields(
                        { name: 'ID',               value: String(p.id),                      inline: true },
                        { name: 'Slug',             value: p.slug,                            inline: true },
                        { name: 'Type',             value: p.type || '—',                     inline: true },
                        { name: 'Version',          value: p.version || '—',                  inline: true },
                        { name: 'Detection',        value: p.detection_status || '—',         inline: true },
                        { name: 'Active',           value: p.is_active ? '✅' : '🚫',         inline: true },
                        { name: 'Created',          value: ts(p.created_at),                  inline: true },
                        { name: 'Description',      value: trunc(p.description, 512) || '—',  inline: false },
                        { name: 'Changelog',        value: trunc(p.changelog,   512) || '—',  inline: false },
                    );
                const types = p.subscription_types?.filter(Boolean) || [];
                if (types.length) {
                    e.addFields({ name: 'Subscription Types', value: types.map(t => `\`${t.id}\` ${t.name} — ${t.duration_days}d — $${t.price}`).join('\n'), inline: false });
                }
                return interaction.editReply({ embeds: [e] });
            }

            if (sub === 'create') {
                const body = {
                    name: interaction.options.getString('name'),
                    slug: interaction.options.getString('slug'),
                    type: interaction.options.getString('type') || 'dll',
                    description: interaction.options.getString('description'),
                };
                const res = await api.products.create(body);
                return interaction.editReply({ content: `✅ Product **${res.data.name}** created (ID: \`${res.data.id}\`).` });
            }

            if (sub === 'update') {
                const id   = interaction.options.getString('id');
                const body = {};
                const name = interaction.options.getString('name');
                const ver  = interaction.options.getString('version');
                const det  = interaction.options.getString('detection_status');
                const act  = interaction.options.getBoolean('active');
                if (name !== null) body.name             = name;
                if (ver  !== null) body.version          = ver;
                if (det  !== null) body.detection_status = det;
                if (act  !== null) body.is_active        = act;
                await api.products.update(id, body);
                return interaction.editReply({ content: `✅ Product \`${id}\` updated.` });
            }

            if (sub === 'delete') {
                const id = interaction.options.getString('id');
                await api.products.delete(id);
                return interaction.editReply({ content: `🗑️ Product \`${id}\` deleted.` });
            }

            if (sub === 'freeze') {
                const id  = interaction.options.getString('id');
                const res = await api.products.freeze(id);
                return interaction.editReply({ content: `🔵 ${res.message}` });
            }

            if (sub === 'unfreeze') {
                const id  = interaction.options.getString('id');
                const res = await api.products.unfreeze(id);
                return interaction.editReply({ content: `🟢 ${res.message}` });
            }

            if (sub === 'compensate') {
                const id   = interaction.options.getString('id');
                const days = interaction.options.getInteger('days');
                const res  = await api.products.compensate(id, days);
                return interaction.editReply({ content: `✅ ${res.message}` });
            }

            if (sub === 'toggle') {
                const id  = interaction.options.getString('id');
                const res = await api.products.toggle(id);
                return interaction.editReply({ content: `✅ Toggled self-freeze on ${res.count} subscription(s).` });
            }
        });
    }
};
