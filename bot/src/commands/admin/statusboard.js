const branding = require('../../utils/branding');
const { ActionRowBuilder, StringSelectMenuBuilder } = require('discord.js');

/**
 * Returns all active products from the DB (max 25 for Discord select menu limit).
 */
function getActiveProducts(db) {
    return db.prepare("SELECT * FROM products_catalog WHERE active = 1 ORDER BY name LIMIT 25").all();
}

/**
 * Builds the live status embed from DB products.
 * Exported so interactionCreate.js can refresh it in-place.
 */
function buildStatusEmbed(db) {
    const products  = getActiveProducts(db);
    const statusRows = db.prepare("SELECT * FROM product_status").all();
    const statusMap  = Object.fromEntries(statusRows.map(r => [r.product, r]));

    const lines = products.map(p => {
        const s    = statusMap[p.name];
        const icon = !s || s.status === 'online' ? '🟢' : s.status === 'maintenance' ? '🟡' : '🔴';
        const note = s?.note ? ` — *${s.note}*` : '';
        return `${p.emoji} ${icon} **${p.name.toUpperCase()}**${note}`;
    });

    return branding.createEmbed()
        .setTitle('📡 Terminated.lol — Live Product Status')
        .setDescription(
            (lines.length ? lines.join('\n') : '*No active products.*') +
            '\n\n*Admins: use the dropdown below to change a product status.*'
        )
        .setFooter({ text: `Last updated: ${new Date().toLocaleString()}` });
}

/**
 * Builds the select menu row populated from DB products.
 */
function buildSelectRow(db) {
    const products = getActiveProducts(db);
    if (products.length === 0) return null;

    const menu = new StringSelectMenuBuilder()
        .setCustomId('status_product')
        .setPlaceholder('🔧 Select a product to update status...')
        .addOptions(products.map(p => ({
            label: p.name.charAt(0).toUpperCase() + p.name.slice(1),
            value: p.name,
            emoji: p.emoji || '📦'
        })));

    return new ActionRowBuilder().addComponents(menu);
}

module.exports = {
    name: 'statusboard',
    buildStatusEmbed,
    buildSelectRow,
    getActiveProducts,
    execute(m, args, c, db) {
        if (!m.member.permissions.has('Administrator')) return;

        const selectRow = buildSelectRow(db);
        if (!selectRow) return m.reply({ content: '❌ No active products. Add some with `+product add`.' });

        m.channel.send({ embeds: [buildStatusEmbed(db)], components: [selectRow] }).then(msg => {
            // Store so interactionCreate can update in-place
            db.prepare("INSERT INTO config (key, value) VALUES ('var_statusboard_msgid', ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(msg.id);
            db.prepare("INSERT INTO config (key, value) VALUES ('var_statusboard_chanid', ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(msg.channel.id);
            m.delete().catch(() => {});
        });
    }
};
