const {
    PermissionsBitField,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ChannelType,
    StringSelectMenuBuilder
} = require('discord.js');

const branding = require('../../utils/branding');
const db       = require('../../database/db');
const trans    = require('discord-html-transcripts');
const { buildStatusEmbed, buildSelectRow } = require('../../commands/admin/statusboard');
const Logger   = require('../../utils/logger');

// In-memory: tracks which product an admin selected before clicking a status button
const pendingStatusChange = new Map(); // userId -> productName

module.exports = {
    name: 'interactionCreate',
    async execute(interaction, client) {

        // ════════════════════════════════════════════════════════════════════
        // SLASH COMMANDS — route to src/slash/**/*.js handlers
        // ════════════════════════════════════════════════════════════════════
        if (interaction.isChatInputCommand()) {
            const cmd = client.slashCommands?.get(interaction.commandName);
            if (!cmd) return;
            try {
                await cmd.execute(interaction, client);
            } catch (err) {
                Logger.error('Slash', `/${interaction.commandName}: ${err.message}`);
                const payload = { content: `❌ An unexpected error occurred.`, ephemeral: true };
                if (interaction.deferred || interaction.replied) {
                    interaction.editReply(payload).catch(() => {});
                } else {
                    interaction.reply(payload).catch(() => {});
                }
            }
            return;
        }

        // ════════════════════════════════════════════════════════════════════
        // STATUS BOARD — Select menu: admin picks a product from DB list
        // ════════════════════════════════════════════════════════════════════
        if (interaction.isStringSelectMenu() && interaction.customId === 'status_product') {
            if (!interaction.member?.permissions.has(PermissionsBitField.Flags.Administrator)) {
                return interaction.reply({ content: '❌ Admins only.', ephemeral: true });
            }

            const product = interaction.values[0];
            pendingStatusChange.set(interaction.user.id, product);

            const current = db.prepare("SELECT * FROM product_status WHERE product=?").get(product);
            const prod    = db.prepare("SELECT emoji FROM products_catalog WHERE name=?").get(product);
            const icon    = !current || current.status === 'online' ? '🟢' : current.status === 'maintenance' ? '🟡' : '🔴';

            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId('status_confirm_online').setLabel('🟢  Online').setStyle(ButtonStyle.Success),
                new ButtonBuilder().setCustomId('status_confirm_maintenance').setLabel('🟡  Maintenance').setStyle(ButtonStyle.Primary),
                new ButtonBuilder().setCustomId('status_confirm_offline').setLabel('🔴  Offline').setStyle(ButtonStyle.Danger)
            );

            return interaction.reply({
                content: [
                    `${prod?.emoji || '📦'} **${product.toUpperCase()}** — Current: ${icon} **${current?.status || 'online'}**`,
                    current?.note ? `> Note: *${current.note}*` : '',
                    '\nSelect new status:'
                ].filter(Boolean).join('\n'),
                components: [row],
                ephemeral: true
            });
        }

        // ════════════════════════════════════════════════════════════════════
        // STATUS BOARD — Buttons: confirm status change
        // ════════════════════════════════════════════════════════════════════
        if (interaction.isButton() && interaction.customId.startsWith('status_confirm_')) {
            if (!interaction.member?.permissions.has(PermissionsBitField.Flags.Administrator)) {
                return interaction.reply({ content: '❌ Admins only.', ephemeral: true });
            }

            const newStatus = interaction.customId.replace('status_confirm_', '');
            const product   = pendingStatusChange.get(interaction.user.id);
            if (!product) {
                return interaction.reply({ content: '❌ Session expired — use the dropdown again.', ephemeral: true });
            }

            // Preserve existing note
            const existing = db.prepare("SELECT note FROM product_status WHERE product=?").get(product);
            db.prepare("INSERT INTO product_status (product, status, note) VALUES (?, ?, ?) ON CONFLICT(product) DO UPDATE SET status=excluded.status")
                .run(product, newStatus, existing?.note || '');

            pendingStatusChange.delete(interaction.user.id);

            // Refresh the status board in-place
            const msgRow  = db.prepare("SELECT value FROM config WHERE key='var_statusboard_msgid'").get();
            const chanRow = db.prepare("SELECT value FROM config WHERE key='var_statusboard_chanid'").get();
            if (msgRow && chanRow) {
                const ch = client.channels.cache.get(chanRow.value);
                if (ch) {
                    const boardMsg = await ch.messages.fetch(msgRow.value).catch(() => null);
                    if (boardMsg) {
                        const newSelectRow = buildSelectRow(db);
                        await boardMsg.edit({
                            embeds: [buildStatusEmbed(db)],
                            components: newSelectRow ? [newSelectRow] : []
                        }).catch(() => {});
                    }
                }
            }

            const icons = { online: '🟢', maintenance: '🟡', offline: '🔴' };
            return interaction.update({
                content: `${icons[newStatus]} **${product.toUpperCase()}** → **${newStatus}** ✅`,
                components: []
            });
        }

        // ════════════════════════════════════════════════════════════════════
        // TICKET RATING — DM buttons (⭐1–⭐5)
        // ════════════════════════════════════════════════════════════════════
        if (interaction.isButton() && interaction.customId.startsWith('rate_')) {
            const parts   = interaction.customId.split('_'); // ['rate', '4', 'STAFFID']
            const rating  = parseInt(parts[1]);
            const staffId = parts.slice(2).join('_');

            db.prepare("INSERT INTO ticket_ratings (staffId, rating, date) VALUES (?, ?, ?)")
                .run(staffId, rating, new Date().toLocaleDateString('en-GB'));

            // Bonus points: 4★ = +2.5, 5★ = +5
            if (rating >= 4) {
                const bonus = rating === 5 ? 5.0 : 2.5;
                db.prepare(`
                    INSERT INTO staff_points (userId, daily, weekly, lifetime) VALUES (?, ?, ?, ?)
                    ON CONFLICT(userId) DO UPDATE
                    SET daily = daily + ?, weekly = weekly + ?, lifetime = lifetime + ?
                `).run(staffId, bonus, bonus, bonus, bonus, bonus, bonus);
            }

            const stars = '⭐'.repeat(rating) + '☆'.repeat(5 - rating);
            return interaction.update({
                content: `${stars} Thanks for your feedback! Rating **${rating}/5** submitted.\n_Your input helps us improve our support quality._`,
                components: [],
                embeds: []
            });
        }

        // ════════════════════════════════════════════════════════════════════
        // From here: button-only interactions
        // ════════════════════════════════════════════════════════════════════
        if (!interaction.isButton()) return;

        // ── OPEN TICKET ───────────────────────────────────────────────────────
        if (interaction.customId === 'create_ticket') {
            // Prevent duplicate by user ID
            const existing = db.prepare("SELECT channelId FROM tickets WHERE openerId=?").get(interaction.user.id);
            if (existing && interaction.guild.channels.cache.has(existing.channelId)) {
                return interaction.reply({ content: `❌ You already have an open ticket: <#${existing.channelId}>`, ephemeral: true });
            }

            const staffRoleIds = db.prepare("SELECT value FROM config WHERE key LIKE 'role_%'").all().map(r => r.value);
            const catRow       = db.prepare("SELECT value FROM config WHERE key='var_ticketcategory'").get();
            const channelName  = 'ticket-' + interaction.user.username.toLowerCase().replace(/[^a-z0-9]/g, '');

            const permissionOverwrites = [
                { id: interaction.guild.roles.everyone.id, deny: [PermissionsBitField.Flags.ViewChannel] },
                { id: interaction.user.id, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] },
                { id: client.user.id, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages, PermissionsBitField.Flags.ManageChannels] },
                ...staffRoleIds.map(id => ({ id, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] }))
            ];

            const channel = await interaction.guild.channels.create({
                name: channelName,
                type: ChannelType.GuildText,
                parent: catRow?.value || null,
                permissionOverwrites
            });

            db.prepare("INSERT OR REPLACE INTO tickets (channelId, openerId, claimedBy, date) VALUES (?, ?, NULL, ?)")
                .run(channel.id, interaction.user.id, new Date().toLocaleDateString('en-GB'));

            const embed = branding.createEmbed()
                .setTitle('🎫 Ticket Opened')
                .setDescription(`Hello <@${interaction.user.id}>!\nPlease describe your issue and a staff member will be with you shortly.`);

            const row = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setCustomId('claim_ticket').setLabel('✋ Claim').setStyle(ButtonStyle.Success),
                new ButtonBuilder().setCustomId('close_ticket').setLabel('🔒 Close').setStyle(ButtonStyle.Danger)
            );

            await channel.send({ content: `<@${interaction.user.id}>`, embeds: [embed], components: [row] });
            return interaction.reply({ content: `✅ Ticket created: <#${channel.id}>`, ephemeral: true });
        }

        // ── CLAIM TICKET ──────────────────────────────────────────────────────
        if (interaction.customId === 'claim_ticket') {
            db.prepare("UPDATE tickets SET claimedBy=? WHERE channelId=?").run(interaction.user.id, interaction.channel.id);
            return interaction.reply({
                embeds: [branding.createEmbed().setDescription(`✋ Ticket is now being handled by <@${interaction.user.id}>.`)]
            });
        }

        // ── CLOSE TICKET ──────────────────────────────────────────────────────
        if (interaction.customId === 'close_ticket') {
            await interaction.reply({ content: '📑 Saving transcript and closing ticket...' });

            const ticketInfo = db.prepare("SELECT * FROM tickets WHERE channelId=?").get(interaction.channel.id);

            // Save transcript
            const attachment = await trans.createTranscript(interaction.channel, { fileName: interaction.channel.name + '.html' }).catch(() => null);
            const logRow     = db.prepare("SELECT value FROM config WHERE key='var_transcriptchannel'").get();
            if (logRow && attachment) {
                const logCh = client.channels.cache.get(logRow.value);
                if (logCh) logCh.send({ content: `🔒 Closed by <@${interaction.user.id}>`, files: [attachment] }).catch(() => {});
            }

            // DM opener with star rating form if ticket was claimed
            if (ticketInfo?.openerId && ticketInfo?.claimedBy) {
                const opener = await client.users.fetch(ticketInfo.openerId).catch(() => null);
                if (opener) {
                    const ratingRow = new ActionRowBuilder().addComponents(
                        new ButtonBuilder().setCustomId(`rate_1_${ticketInfo.claimedBy}`).setLabel('⭐ 1').setStyle(ButtonStyle.Secondary),
                        new ButtonBuilder().setCustomId(`rate_2_${ticketInfo.claimedBy}`).setLabel('⭐ 2').setStyle(ButtonStyle.Secondary),
                        new ButtonBuilder().setCustomId(`rate_3_${ticketInfo.claimedBy}`).setLabel('⭐ 3').setStyle(ButtonStyle.Secondary),
                        new ButtonBuilder().setCustomId(`rate_4_${ticketInfo.claimedBy}`).setLabel('⭐ 4').setStyle(ButtonStyle.Success),
                        new ButtonBuilder().setCustomId(`rate_5_${ticketInfo.claimedBy}`).setLabel('⭐ 5').setStyle(ButtonStyle.Success)
                    );
                    opener.send({
                        embeds: [branding.createEmbed()
                            .setTitle('⭐ Rate Your Support Experience')
                            .setDescription(
                                `Your ticket with **Terminated.lol** has been closed.\n` +
                                `How would you rate the support from <@${ticketInfo.claimedBy}>?\n\n` +
                                `*Click a star — 5 is the best!*`
                            )],
                        components: [ratingRow]
                    }).catch(() => {});
                }
            }

            if (ticketInfo) db.prepare("DELETE FROM tickets WHERE channelId=?").run(interaction.channel.id);
            setTimeout(() => interaction.channel.delete().catch(() => {}), 3000);
        }
    }
};