const branding = require('../../utils/branding');

module.exports = {
    name: 'points',
    execute(m, args, c, db) {
        if (!m.member.permissions.has('Administrator')) return;

        const sub    = args[0]?.toLowerCase();
        const action = args[1]?.toLowerCase();

        // ── +points bonus view ────────────────────────────────────────────────
        if (sub === 'bonus' && action === 'view') {
            const cats = db.prepare("SELECT * FROM bonus_categories").all();
            const desc = cats.length
                ? cats.map(r => `**${r.categoryId}** → \`${r.multiplier}x\``).join('\n')
                : 'No bonus categories configured.';
            return m.reply({ embeds: [branding.createEmbed().setTitle('📊 Bonus Categories').setDescription(desc)] });
        }

        // ── +points bonus add [categoryId] ───────────────────────────────────
        if (sub === 'bonus' && action === 'add') {
            const catId = args[2];
            if (!catId) return m.reply({ content: '❌ `+points bonus add [categoryId]`' });
            db.prepare("INSERT OR IGNORE INTO bonus_categories (categoryId, multiplier) VALUES (?, 1.75)").run(catId);
            return m.reply({ content: `✅ Bonus category **${catId}** added at **1.75x**. Change with \`+points bonus set ${catId} [mult]\`` });
        }

        // ── +points bonus remove [categoryId] ────────────────────────────────
        if (sub === 'bonus' && action === 'remove') {
            const catId = args[2];
            if (!catId) return m.reply({ content: '❌ `+points bonus remove [categoryId]`' });
            db.prepare("DELETE FROM bonus_categories WHERE categoryId=?").run(catId);
            return m.reply({ content: `🗑️ Bonus category **${catId}** removed.` });
        }

        // ── +points bonus set [categoryId] [multiplier] ───────────────────────
        if (sub === 'bonus' && action === 'set') {
            const catId = args[2];
            const mult  = parseFloat(args[3]);
            if (!catId || isNaN(mult)) return m.reply({ content: '❌ `+points bonus set [categoryId] [multiplier]`' });
            db.prepare("INSERT INTO bonus_categories (categoryId, multiplier) VALUES (?, ?) ON CONFLICT(categoryId) DO UPDATE SET multiplier=excluded.multiplier")
                .run(catId, mult);
            return m.reply({ content: `✅ Category **${catId}** set to **${mult}x**.` });
        }

        // ── +points special set [amount] ─────────────────────────────────────
        if (sub === 'special' && action === 'set') {
            const amount = parseFloat(args[2]);
            if (isNaN(amount)) return m.reply({ content: '❌ `+points special set [amount]`' });
            db.prepare("INSERT INTO config (key, value) VALUES ('var_specialbonus', ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value")
                .run(String(amount));
            return m.reply({ content: `✅ Special per-message bonus set to **${amount} pts**.` });
        }

        m.reply({ content: '❌ Usage:\n`+points bonus [add/remove/set/view] [categoryId] [mult?]`\n`+points special set [amount]`' });
    }
};
