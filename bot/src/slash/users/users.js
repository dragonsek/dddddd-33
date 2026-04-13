const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const api  = require('../../services/apiClient');
const { safe, embed, ts, trunc, statusBadge } = require('../../utils/slashUtil');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('users')
        .setDescription('User management')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addSubcommand(s => s
            .setName('info')
            .setDescription('View user info')
            .addStringOption(o => o.setName('id').setDescription('User ID or Discord ID').setRequired(true)))
        .addSubcommand(s => s
            .setName('ban')
            .setDescription('Ban a user')
            .addStringOption(o => o.setName('id').setDescription('User ID').setRequired(true))
            .addStringOption(o => o.setName('reason').setDescription('Ban reason')))
        .addSubcommand(s => s
            .setName('unban')
            .setDescription('Unban a user')
            .addStringOption(o => o.setName('id').setDescription('User ID').setRequired(true)))
        .addSubcommand(s => s
            .setName('ban_info')
            .setDescription('View ban details for a user')
            .addStringOption(o => o.setName('id').setDescription('User ID').setRequired(true)))
        .addSubcommand(s => s
            .setName('reset_hwid')
            .setDescription('Reset a user\'s HWID lock')
            .addStringOption(o => o.setName('id').setDescription('User ID').setRequired(true)))
        .addSubcommand(s => s
            .setName('update')
            .setDescription('Update user fields')
            .addStringOption(o => o.setName('id').setDescription('User ID').setRequired(true))
            .addStringOption(o => o.setName('email').setDescription('New email'))),

    async execute(interaction) {
        const sub = interaction.options.getSubcommand();
        await interaction.deferReply({ ephemeral: true });

        await safe(interaction, async () => {
            if (sub === 'info') {
                const id  = interaction.options.getString('id');
                const res = await api.users.info(id);
                const u   = res.data;

                const e = embed()
                    .setTitle(`👤 User: ${u.discord_username || u.id}`)
                    .addFields(
                        { name: 'DB ID',          value: String(u.id),               inline: true },
                        { name: 'Discord ID',      value: u.discord_id || '—',        inline: true },
                        { name: 'Banned',          value: u.is_banned ? '🔴 Yes' : '🟢 No', inline: true },
                        { name: 'Email',           value: u.email || '—',             inline: true },
                        { name: 'HWID',            value: trunc(u.hwid, 40) || '—',   inline: true },
                        { name: 'Last Login',      value: ts(u.last_login),           inline: true },
                        { name: 'Created',         value: ts(u.created_at),           inline: true },
                        { name: 'Last IP',         value: u.ip_last || '—',           inline: true },
                    );
                if (u.is_banned) e.addFields({ name: '🔴 Ban Reason', value: u.ban_reason || '—', inline: false });
                return interaction.editReply({ embeds: [e] });
            }

            if (sub === 'ban') {
                const id     = interaction.options.getString('id');
                const reason = interaction.options.getString('reason') || 'No reason provided';
                await api.users.ban(id, reason);
                return interaction.editReply({ content: `🔴 User \`${id}\` banned.` });
            }

            if (sub === 'unban') {
                const id = interaction.options.getString('id');
                await api.users.unban(id);
                return interaction.editReply({ content: `✅ User \`${id}\` unbanned.` });
            }

            if (sub === 'ban_info') {
                const id  = interaction.options.getString('id');
                const res = await api.users.banInfo(id);
                const u   = res.data;
                const e   = embed()
                    .setTitle(`🔴 Ban Info — User ${id}`)
                    .addFields(
                        { name: 'Banned',     value: u.is_banned ? 'Yes' : 'No', inline: true },
                        { name: 'Reason',     value: u.ban_reason || '—',        inline: true },
                    );
                return interaction.editReply({ embeds: [e] });
            }

            if (sub === 'reset_hwid') {
                const id = interaction.options.getString('id');
                await api.users.resetHwid(id);
                return interaction.editReply({ content: `✅ HWID reset for user \`${id}\`.` });
            }

            if (sub === 'update') {
                const id    = interaction.options.getString('id');
                const email = interaction.options.getString('email');
                const body  = {};
                if (email) body.email = email;
                await api.users.update(id, body);
                return interaction.editReply({ content: `✅ User \`${id}\` updated.` });
            }
        });
    }
};
