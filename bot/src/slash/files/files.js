const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const api  = require('../../services/apiClient');
const { safe, embed, ts, trunc } = require('../../utils/slashUtil');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('files')
        .setDescription('File management')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addSubcommand(s => s
            .setName('list')
            .setDescription('List all uploaded files'))
        .addSubcommand(s => s
            .setName('get')
            .setDescription('Get file info by ID')
            .addStringOption(o => o.setName('id').setDescription('File ID').setRequired(true))),

    async execute(interaction) {
        const sub = interaction.options.getSubcommand();
        await interaction.deferReply({ ephemeral: true });

        await safe(interaction, async () => {
            if (sub === 'list') {
                const res  = await api.files.list();
                const rows = res.data || [];
                const lines = rows.slice(0, 20).map(f =>
                    `\`${f.id}\` **${f.original_name || f.name}** — ${(f.size_bytes / 1024 / 1024).toFixed(2)} MB — uploaded ${ts(f.created_at)}`
                );
                const e = embed()
                    .setTitle('📁 Files')
                    .setDescription(lines.join('\n') || 'No files uploaded.');
                return interaction.editReply({ embeds: [e] });
            }

            if (sub === 'get') {
                const id  = interaction.options.getString('id');
                const res = await api.files.info(id);
                const f   = res.data;
                const mb  = f.size_bytes ? (f.size_bytes / 1024 / 1024).toFixed(2) : '—';
                const e   = embed()
                    .setTitle(`📁 File: ${f.original_name || f.name}`)
                    .addFields(
                        { name: 'ID',       value: String(f.id),        inline: true },
                        { name: 'Size',     value: `${mb} MB`,           inline: true },
                        { name: 'SHA256',   value: trunc(f.sha256, 40),  inline: false },
                        { name: 'Uploaded', value: ts(f.created_at),    inline: true },
                        { name: 'Updated',  value: ts(f.updated_at),    inline: true },
                    );
                return interaction.editReply({ embeds: [e] });
            }
        });
    }
};
