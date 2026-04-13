const branding = require('../../utils/branding');
const db       = require('../../database/db');

// Original 11 shortcuts kept as aliases for backward compatibility.
// New products added via +product add are accessible via +product [name].
const SHORTCUTS = ['fortnite', 'rust', 'cs2', 'eft', 'r6', 'apex', 'monoauth', 'melonapi', 'reseller', 'loader', 'unbranded'];

function sendProductEmbed(m, productName) {
    const p = db.prepare("SELECT * FROM products_catalog WHERE name=? AND active=1").get(productName);
    if (!p) return m.reply({ content: `❌ Product \`${productName}\` not found or disabled.` });

    const statusRow = db.prepare("SELECT * FROM product_status WHERE product=?").get(productName);
    const icon = !statusRow || statusRow.status === 'online' ? '🟢' : statusRow.status === 'maintenance' ? '🟡' : '🔴';

    const e = branding.createEmbed()
        .setTitle(`${p.emoji} ${p.name.charAt(0).toUpperCase() + p.name.slice(1)} — Purchase Info`)
        .setDescription([
            p.description || '*No description set.*',
            '',
            `**Status:** ${icon} ${statusRow?.status || 'online'}${statusRow?.note ? ` — *${statusRow.note}*` : ''}`,
            '',
            p.url ? `🛒 **Purchase:** [Click here](${p.url})` : '🛒 **Purchase link not configured.**',
            `📩 **Questions?** Open a ticket or ask a staff member.`,
        ].join('\n'));
    m.reply({ embeds: [e] });
}

// Export an array: one handler per shortcut, all reading from DB
module.exports = SHORTCUTS.map(key => ({
    name: key,
    execute(m) { sendProductEmbed(m, key); }
}));
