const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const api  = require('../../services/apiClient');
const { safe, embed, ts } = require('../../utils/slashUtil');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('guilds')
        .setDescription('Discord guild management')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addSubcommand(s => s
            .setName('list')
            .setDescription('List all managed guilds'))
        .addSubcommand(s => s
            .setName('get')
            .setDescription('Get a guild by ID')
            .addStringOption(o => o.setName('id').setDescription('Guild DB ID or Discord guild ID').setRequired(true)))
        .addSubcommand(s => s
            .setName('setup')
            .setDescription('Register/update a guild in the system')
            .addStringOption(o => o.setName('guild_id').setDescription('Discord guild ID').setRequired(true))
            .addStringOption(o => o.setName('brand_id').setDescription('Brand ID'))
            .addStringOption(o => o.setName('owner_discord_id').setDescription('Owner Discord ID')))
        .addSubcommand(s => s
            .setName('update')
            .setDescription('Update a guild')
            .addStringOption(o => o.setName('id').setDescription('Guild DB ID').setRequired(true))
            .addStringOption(o => o.setName('brand_id').setDescription('New brand ID')))
        .addSubcommand(s => s
            .setName('delete')
            .setDescription('Remove a guild from the system')
            .addStringOption(o => o.setName('id').setDescription('Guild DB ID').setRequired(true))),

    async execute(interaction) {
        const sub = interaction.options.getSubcommand();
        await interaction.deferReply({ ephemeral: true });

        await safe(interaction, async () => {
            if (sub === 'list') {
                const res  = await api.guilds.list();
                const rows = res.data || [];
                const lines = rows.map(g =>
                    `\`${g.id}\` Guild \`${g.guild_id}\` — Brand \`${g.brand_id || '—'}\` — Setup ${ts(g.setup_at)}`
                );
                const e = embed()
                    .setTitle('🏰 Managed Guilds')
                    .setDescription(lines.join('\n') || 'No guilds.');
                return interaction.editReply({ embeds: [e] });
            }

            if (sub === 'get') {
                const id  = interaction.options.getString('id');
                const res = await api.guilds.info(id);
                const g   = res.data;
                const e   = embed()
                    .setTitle(`🏰 Guild ${g.guild_id}`)
                    .addFields(
                        { name: 'DB ID',    value: String(g.id),          inline: true },
                        { name: 'Brand',    value: String(g.brand_id || '—'), inline: true },
                        { name: 'Owner',    value: g.owner_discord_id || '—', inline: true },
                        { name: 'Setup',    value: ts(g.setup_at),         inline: true },
                    );
                return interaction.editReply({ embeds: [e] });
            }

            if (sub === 'setup') {
                const body = {
                    guild_id:         interaction.options.getString('guild_id'),
                    brand_id:         interaction.options.getString('brand_id'),
                    owner_discord_id: interaction.options.getString('owner_discord_id'),
                };
                const res = await api.guilds.setup(body);
                return interaction.editReply({ content: `✅ Guild \`${res.data.guild_id}\` set up (DB ID: \`${res.data.id}\`).` });
            }

            if (sub === 'update') {
                const id      = interaction.options.getString('id');
                const brandId = interaction.options.getString('brand_id');
                await api.guilds.update(id, { brand_id: brandId });
                return interaction.editReply({ content: `✅ Guild \`${id}\` updated.` });
            }

            if (sub === 'delete') {
                const id = interaction.options.getString('id');
                await api.guilds.delete(id);
                return interaction.editReply({ content: `🗑️ Guild \`${id}\` removed.` });
            }
        });
    }
};
