const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const api  = require('../../services/apiClient');
const { safe, embed, ts, trunc, statusBadge } = require('../../utils/slashUtil');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('licenses')
        .setDescription('License key management')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addSubcommand(s => s
            .setName('generate')
            .setDescription('Generate one or more license keys')
            .addStringOption(o => o.setName('product_id').setDescription('Product ID or slug').setRequired(true))
            .addStringOption(o => o.setName('type_id').setDescription('Subscription type ID').setRequired(true))
            .addIntegerOption(o => o.setName('count').setDescription('Number of keys (default 1)'))
            .addStringOption(o => o.setName('note').setDescription('Internal note')))
        .addSubcommand(s => s
            .setName('info')
            .setDescription('Look up a license key')
            .addStringOption(o => o.setName('key').setDescription('License key (TERM-XXXX-...)').setRequired(true)))
        .addSubcommand(s => s
            .setName('revoke')
            .setDescription('Revoke a license key')
            .addStringOption(o => o.setName('id').setDescription('License ID').setRequired(true)))
        .addSubcommand(s => s
            .setName('update')
            .setDescription('Update a license (note, active status)')
            .addStringOption(o => o.setName('id').setDescription('License ID').setRequired(true))
            .addStringOption(o => o.setName('note').setDescription('New note'))
            .addBooleanOption(o => o.setName('active').setDescription('Set active status')))
        .addSubcommand(s => s
            .setName('ban')
            .setDescription('Ban a license key')
            .addStringOption(o => o.setName('id').setDescription('License ID').setRequired(true))
            .addStringOption(o => o.setName('reason').setDescription('Ban reason')))
        .addSubcommand(s => s
            .setName('reset_hwid')
            .setDescription('Reset HWID lock on a license')
            .addStringOption(o => o.setName('id').setDescription('License ID').setRequired(true))),

    async execute(interaction) {
        const sub = interaction.options.getSubcommand();
        await interaction.deferReply({ ephemeral: true });

        await safe(interaction, async () => {
            // ── generate ────────────────────────────────────────────────────
            if (sub === 'generate') {
                const productId = interaction.options.getString('product_id');
                const typeId    = interaction.options.getString('type_id');
                const count     = interaction.options.getInteger('count') || 1;
                const note      = interaction.options.getString('note');

                const res = await api.licenses.generate({ product_id: productId, subscription_type_id: typeId, count, note });
                const keys = Array.isArray(res.data) ? res.data : [res.data];
                const keyList = keys.map(k => `\`${k.key}\``).join('\n');

                const e = embed()
                    .setTitle(`🔑 Generated ${keys.length} License Key(s)`)
                    .setDescription(keyList.length > 3800 ? keyList.slice(0, 3800) + '\n…' : keyList)
                    .addFields(
                        { name: 'Product', value: productId, inline: true },
                        { name: 'Type',    value: typeId,    inline: true },
                    );
                return interaction.editReply({ embeds: [e] });
            }

            // ── info ─────────────────────────────────────────────────────────
            if (sub === 'info') {
                const key = interaction.options.getString('key');
                const res = await api.licenses.info(key);
                const l   = res.data;

                const e = embed()
                    .setTitle(`🔑 License: \`${l.key}\``)
                    .addFields(
                        { name: 'ID',         value: String(l.id),                  inline: true },
                        { name: 'Status',     value: statusBadge(l),                inline: true },
                        { name: 'Product',    value: String(l.product_id || '—'),    inline: true },
                        { name: 'Owner',      value: l.owner_id ? `<@${l.owner_id}>` : '—', inline: true },
                        { name: 'HWID Lock',  value: l.hwid_lock || '—',            inline: true },
                        { name: 'Created',    value: ts(l.created_at),              inline: true },
                        { name: 'Expires',    value: ts(l.expires_at),              inline: true },
                        { name: 'Note',       value: trunc(l.note, 256) || '—',     inline: false },
                    );
                if (l.is_banned) e.addFields({ name: '🔴 Ban Reason', value: l.ban_reason || '—', inline: false });
                return interaction.editReply({ embeds: [e] });
            }

            // ── revoke ───────────────────────────────────────────────────────
            if (sub === 'revoke') {
                const id = interaction.options.getString('id');
                await api.licenses.revoke(id);
                return interaction.editReply({ content: `✅ License \`${id}\` revoked.` });
            }

            // ── update ───────────────────────────────────────────────────────
            if (sub === 'update') {
                const id     = interaction.options.getString('id');
                const note   = interaction.options.getString('note');
                const active = interaction.options.getBoolean('active');
                const body   = {};
                if (note   !== null) body.note      = note;
                if (active !== null) body.is_active  = active;
                await api.licenses.update(id, body);
                return interaction.editReply({ content: `✅ License \`${id}\` updated.` });
            }

            // ── ban ──────────────────────────────────────────────────────────
            if (sub === 'ban') {
                const id     = interaction.options.getString('id');
                const reason = interaction.options.getString('reason') || 'No reason provided';
                await api.licenses.ban(id, reason);
                return interaction.editReply({ content: `🔴 License \`${id}\` banned.` });
            }

            // ── reset_hwid ───────────────────────────────────────────────────
            if (sub === 'reset_hwid') {
                const id = interaction.options.getString('id');
                await api.licenses.resetHwid(id);
                return interaction.editReply({ content: `✅ HWID reset for license \`${id}\`.` });
            }
        });
    }
};
