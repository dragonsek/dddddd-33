const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const api  = require('../../services/apiClient');
const { safe, embed, ts } = require('../../utils/slashUtil');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('bots')
        .setDescription('White-label Discord bot management')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addSubcommand(s => s
            .setName('list')
            .setDescription('List all registered bots'))
        .addSubcommand(s => s
            .setName('create')
            .setDescription('Register a new bot (token will be encrypted)')
            .addStringOption(o => o.setName('token').setDescription('Bot token').setRequired(true))
            .addStringOption(o => o.setName('brand_id').setDescription('Brand ID'))
            .addStringOption(o => o.setName('client_id').setDescription('Bot client/application ID'))
            .addStringOption(o => o.setName('guild_id').setDescription('Target guild ID')))
        .addSubcommand(s => s
            .setName('update')
            .setDescription('Update bot metadata')
            .addStringOption(o => o.setName('id').setDescription('Bot DB ID').setRequired(true))
            .addStringOption(o => o.setName('status').setDescription('online / offline / error'))
            .addStringOption(o => o.setName('guild_id').setDescription('New guild ID')))
        .addSubcommand(s => s
            .setName('delete')
            .setDescription('Remove a bot from the registry')
            .addStringOption(o => o.setName('id').setDescription('Bot DB ID').setRequired(true))),

    async execute(interaction) {
        const sub = interaction.options.getSubcommand();
        await interaction.deferReply({ ephemeral: true });

        await safe(interaction, async () => {
            if (sub === 'list') {
                const res  = await api.bots.list();
                const rows = res.data || [];
                const lines = rows.map(b =>
                    `\`${b.id}\` Client \`${b.client_id || '—'}\` — Status \`${b.status || '—'}\` — Guild \`${b.guild_id || '—'}\` — ${ts(b.created_at)}`
                );
                const e = embed()
                    .setTitle('🤖 Registered Bots')
                    .setDescription(lines.join('\n') || 'No bots registered.');
                return interaction.editReply({ embeds: [e] });
            }

            if (sub === 'create') {
                const body = {
                    token:     interaction.options.getString('token'),
                    brand_id:  interaction.options.getString('brand_id'),
                    client_id: interaction.options.getString('client_id'),
                    guild_id:  interaction.options.getString('guild_id'),
                };
                const res = await api.bots.create(body);
                return interaction.editReply({ content: `✅ Bot registered (ID: \`${res.data.id}\`). Token encrypted.` });
            }

            if (sub === 'update') {
                const id     = interaction.options.getString('id');
                const body   = {};
                const status = interaction.options.getString('status');
                const guild  = interaction.options.getString('guild_id');
                if (status) body.status   = status;
                if (guild)  body.guild_id = guild;
                const res = await api.bots.update(id, body);
                return interaction.editReply({ content: `✅ Bot \`${id}\` updated — status: \`${res.data.status}\`.` });
            }

            if (sub === 'delete') {
                const id = interaction.options.getString('id');
                await api.bots.delete(id);
                return interaction.editReply({ content: `🗑️ Bot \`${id}\` removed.` });
            }
        });
    }
};
