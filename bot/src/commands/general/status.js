const branding = require('../../utils/branding');

module.exports = {
    name: 'status',
    execute(m, args, c, db) {

        // ── Admin: +status [product] [status] [note?] ──────────────────────────
        if (m.member.permissions.has('Administrator') && args[0] && args[1]) {
            const name      = args[0].toLowerCase();
            const newStatus = args[1].toLowerCase();
            const note      = args.slice(2).join(' ') || '';

            const product = db.prepare("SELECT * FROM products_catalog WHERE name=?").get(name);
            if (!product) return m.reply({ content: `❌ Product \`${name}\` not found. Use \`+product list\` to see all products.` });
            if (!['online', 'offline', 'maintenance'].includes(newStatus))
                return m.reply({ content: '❌ Status must be: `online`, `offline`, or `maintenance`.' });

            db.prepare("INSERT INTO product_status (product, status, note) VALUES (?, ?, ?) ON CONFLICT(product) DO UPDATE SET status=excluded.status, note=excluded.note")
                .run(name, newStatus, note);

            const icon = newStatus === 'online' ? '🟢' : newStatus === 'maintenance' ? '🟡' : '🔴';
            return m.reply({ content: `${icon} **${name.toUpperCase()}** → **${newStatus}**${note ? ' — ' + note : ''}.\n_Tip: \`+statusboard\` posts a live interactive panel._` });
        }

        // ── Public: +status ────────────────────────────────────────────────────
        const products   = db.prepare("SELECT * FROM products_catalog WHERE active = 1 ORDER BY name").all();
        const statusRows = db.prepare("SELECT * FROM product_status").all();
        const statusMap  = Object.fromEntries(statusRows.map(r => [r.product, r]));

        const lines = products.map(p => {
            const s    = statusMap[p.name];
            const icon = !s || s.status === 'online' ? '🟢' : s.status === 'maintenance' ? '🟡' : '🔴';
            const note = s?.note ? ` — *${s.note}*` : '';
            return `${p.emoji} ${icon} **${p.name.toUpperCase()}**${note}`;
        });

        const e = branding.createEmbed()
            .setTitle('📡 Terminated.lol — Product Status')
            .setDescription(lines.length ? lines.join('\n') : '*No active products.*')
            .setFooter({ text: 'Terminated.lol • 2026 | Admins: use +statusboard for the interactive panel' });

        m.channel.send({ embeds: [e] });
    }
};
