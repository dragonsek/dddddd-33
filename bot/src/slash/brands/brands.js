const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const api  = require('../../services/apiClient');
const { safe, embed, ts } = require('../../utils/slashUtil');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('brands')
        .setDescription('Brand management')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addSubcommand(s => s
            .setName('list')
            .setDescription('List all brands'))
        .addSubcommand(s => s
            .setName('get')
            .setDescription('Get a brand by ID')
            .addStringOption(o => o.setName('id').setDescription('Brand ID').setRequired(true)))
        .addSubcommand(s => s
            .setName('create')
            .setDescription('Create a new brand')
            .addStringOption(o => o.setName('name').setDescription('Brand name').setRequired(true))
            .addStringOption(o => o.setName('slug').setDescription('URL slug').setRequired(true))
            .addStringOption(o => o.setName('logo_url').setDescription('Logo URL'))
            .addStringOption(o => o.setName('guild_id').setDescription('Discord guild ID')))
        .addSubcommand(s => s
            .setName('update')
            .setDescription('Update a brand')
            .addStringOption(o => o.setName('id').setDescription('Brand ID').setRequired(true))
            .addStringOption(o => o.setName('name').setDescription('New name'))
            .addStringOption(o => o.setName('logo_url').setDescription('New logo URL')))
        .addSubcommand(s => s
            .setName('delete')
            .setDescription('Delete a brand')
            .addStringOption(o => o.setName('id').setDescription('Brand ID').setRequired(true))),

    async execute(interaction) {
        const sub = interaction.options.getSubcommand();
        await interaction.deferReply({ ephemeral: true });

        await safe(interaction, async () => {
            if (sub === 'list') {
                const res  = await api.brands.list();
                const rows = res.data || [];
                const lines = rows.map(b => `\`${b.id}\` **${b.name}** (\`${b.slug}\`) — Guild: \`${b.discord_guild_id || '—'}\``);
                const e = embed()
                    .setTitle('🏷️ Brands')
                    .setDescription(lines.join('\n') || 'No brands.');
                return interaction.editReply({ embeds: [e] });
            }

            if (sub === 'get') {
                const id  = interaction.options.getString('id');
                const res = await api.brands.info(id);
                const b   = res.data;
                const e   = embed()
                    .setTitle(`🏷️ Brand: ${b.name}`)
                    .addFields(
                        { name: 'ID',       value: String(b.id),                 inline: true },
                        { name: 'Slug',     value: b.slug,                       inline: true },
                        { name: 'Guild',    value: b.discord_guild_id || '—',    inline: true },
                        { name: 'Logo',     value: b.logo_url || '—',            inline: false },
                        { name: 'Created',  value: ts(b.created_at),             inline: true },
                    );
                if (b.logo_url) e.setThumbnail(b.logo_url);
                return interaction.editReply({ embeds: [e] });
            }

            if (sub === 'create') {
                const body = {
                    name:              interaction.options.getString('name'),
                    slug:              interaction.options.getString('slug'),
                    logo_url:          interaction.options.getString('logo_url'),
                    discord_guild_id:  interaction.options.getString('guild_id'),
                };
                const res = await api.brands.create(body);
                return interaction.editReply({ content: `✅ Brand **${res.data.name}** created (ID: \`${res.data.id}\`).` });
            }

            if (sub === 'update') {
                const id   = interaction.options.getString('id');
                const body = {};
                const name = interaction.options.getString('name');
                const logo = interaction.options.getString('logo_url');
                if (name) body.name     = name;
                if (logo) body.logo_url = logo;
                await api.brands.update(id, body);
                return interaction.editReply({ content: `✅ Brand \`${id}\` updated.` });
            }

            if (sub === 'delete') {
                const id = interaction.options.getString('id');
                await api.brands.delete(id);
                return interaction.editReply({ content: `🗑️ Brand \`${id}\` deleted.` });
            }
        });
    }
};
