const branding = require('../../utils/branding');

module.exports = {
    name: 'product',
    execute(m, args, c, db) {
        const sub = args[0]?.toLowerCase();

        // ── +product list ─────────────────────────────────────────────────────
        if (!sub || sub === 'list') {
            const all = db.prepare("SELECT * FROM products_catalog ORDER BY name").all();
            const lines = all.map(p => {
                const status = p.active ? '✅' : '🚫';
                return `${status} ${p.emoji} **${p.name}** — ${p.description || '*No description*'}\n> [Purchase](${p.url || '#'})`;
            });
            const e = branding.createEmbed()
                .setTitle('📦 Product Catalogue')
                .setDescription(lines.join('\n\n') || 'No products yet.');
            return m.reply({ embeds: [e] });
        }

        // ── Admin-only commands below ─────────────────────────────────────────
        const isAdmin = m.member.permissions.has('Administrator');

        // ── +product add [name] [emoji] [url] ─────────────────────────────────
        if (sub === 'add') {
            if (!isAdmin) return;
            const name  = args[1]?.toLowerCase();
            const emoji = args[2] || '📦';
            const url   = args[3] || '';
            if (!name) return m.reply({ content: '❌ `+product add [name] [emoji] [url]`\nThen set description with `+product edit [name] desc [text]`' });
            const existed = db.prepare("SELECT name FROM products_catalog WHERE name=?").get(name);
            if (existed) return m.reply({ content: `❌ Product \`${name}\` already exists. Use \`+product edit\` to update it.` });
            db.prepare("INSERT INTO products_catalog (name, emoji, url) VALUES (?, ?, ?)").run(name, emoji, url);
            return m.reply({ content: [
                `✅ Product \`${name}\` created with ${emoji}.`,
                `> Set description: \`+product edit ${name} desc [your description]\``,
                `> Set URL: \`+product edit ${name} url [your url]\``,
                `> Disable from board: \`+product disable ${name}\``,
            ].join('\n') });
        }

        // ── +product edit [name] [field] [value...] ───────────────────────────
        if (sub === 'edit') {
            if (!isAdmin) return;
            const name  = args[1]?.toLowerCase();
            const field = args[2]?.toLowerCase();
            const value = args.slice(3).join(' ');
            if (!name || !field || !value)
                return m.reply({ content: '❌ `+product edit [name] [emoji|url|desc] [value]`' });
            const p = db.prepare("SELECT * FROM products_catalog WHERE name=?").get(name);
            if (!p) return m.reply({ content: `❌ Product \`${name}\` not found. See \`+product list\`.` });

            const colMap = { emoji: 'emoji', url: 'url', desc: 'description', description: 'description' };
            const col = colMap[field];
            if (!col) return m.reply({ content: '❌ Valid fields: `emoji`, `url`, `desc`' });

            db.prepare(`UPDATE products_catalog SET ${col} = ? WHERE name = ?`).run(value, name);
            return m.reply({ content: `✅ **${name}** — \`${field}\` updated to: ${value}` });
        }

        // ── +product disable [name] ───────────────────────────────────────────
        if (sub === 'disable') {
            if (!isAdmin) return;
            const name = args[1]?.toLowerCase();
            if (!name) return m.reply({ content: '❌ `+product disable [name]`' });
            db.prepare("UPDATE products_catalog SET active = 0 WHERE name = ?").run(name);
            return m.reply({ content: `🚫 Product \`${name}\` disabled — hidden from the status board and catalogue.` });
        }

        // ── +product enable [name] ────────────────────────────────────────────
        if (sub === 'enable') {
            if (!isAdmin) return;
            const name = args[1]?.toLowerCase();
            if (!name) return m.reply({ content: '❌ `+product enable [name]`' });
            db.prepare("UPDATE products_catalog SET active = 1 WHERE name = ?").run(name);
            return m.reply({ content: `✅ Product \`${name}\` re-enabled.` });
        }

        // ── +product remove [name] ────────────────────────────────────────────
        if (sub === 'remove' || sub === 'delete') {
            if (!isAdmin) return;
            const name = args[1]?.toLowerCase();
            if (!name) return m.reply({ content: '❌ `+product remove [name]`' });
            const existed = db.prepare("DELETE FROM products_catalog WHERE name=?").run(name).changes;
            // Also remove from product_status
            db.prepare("DELETE FROM product_status WHERE product=?").run(name);
            return m.reply({ content: existed ? `🗑️ Product \`${name}\` permanently deleted.` : `❌ Product \`${name}\` not found.` });
        }

        // ── +product [name] — view a specific product ─────────────────────────
        const name = sub;
        const p = db.prepare("SELECT * FROM products_catalog WHERE name=? AND active=1").get(name);
        if (!p) return m.reply({ content: `❌ Product \`${name}\` not found or disabled. See \`+product list\`.` });

        const statusRow = db.prepare("SELECT * FROM product_status WHERE product=?").get(name);
        const icon = !statusRow || statusRow.status === 'online' ? '🟢' : statusRow.status === 'maintenance' ? '🟡' : '🔴';

        const e = branding.createEmbed()
            .setTitle(`${p.emoji} ${p.name.charAt(0).toUpperCase() + p.name.slice(1)} — Purchase Info`)
            .setDescription([
                p.description || '*No description set.*',
                '',
                `**Status:** ${icon} ${statusRow?.status || 'online'}${statusRow?.note ? ` — *${statusRow.note}*` : ''}`,
                '',
                p.url ? `🛒 **Purchase:** [Click here](${p.url})` : '🛒 **Purchase link not set.**',
                `📩 **Questions?** Open a ticket or ask a staff member.`,
            ].join('\n'));
        m.reply({ embeds: [e] });
    }
};
