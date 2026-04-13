const branding = require('../../utils/branding');
const { isStaff } = require('../../utils/staffUtil');

module.exports = {
    name: 'tag',
    aliases: ['tags'],
    execute(m, args, c, db) {
        const sub = args[0]?.toLowerCase();

        // ── +tag list ─────────────────────────────────────────────────────────
        if (!sub || sub === 'list') {
            const all  = db.prepare("SELECT name FROM tags ORDER BY name").all();
            const desc = all.length
                ? all.map(t => `\`${t.name}\``).join(', ')
                : 'No tags saved yet. Staff can add them with `+tag add [name] [content]`.';
            return m.reply({ embeds: [branding.createEmbed().setTitle('🏷️ Available Tags').setDescription(desc)] });
        }

        // ── +tag add [name] [content] (staff only) ────────────────────────────
        if (sub === 'add') {
            if (!isStaff(m.member, db)) return m.reply({ content: '❌ Staff only.' });
            const name    = args[1]?.toLowerCase();
            const content = args.slice(2).join(' ');
            if (!name || !content) return m.reply({ content: '❌ `+tag add [name] [content]`' });
            db.prepare("INSERT INTO tags (name, content) VALUES (?, ?) ON CONFLICT(name) DO UPDATE SET content=excluded.content")
                .run(name, content);
            return m.reply({ content: `✅ Tag \`${name}\` saved. Use \`+tag ${name}\` to send it.` });
        }

        // ── +tag del [name] (admin only) ──────────────────────────────────────
        if (sub === 'del' || sub === 'delete') {
            if (!m.member.permissions.has('Administrator')) return;
            const name = args[1]?.toLowerCase();
            if (!name) return m.reply({ content: '❌ `+tag del [name]`' });
            const existed = db.prepare("DELETE FROM tags WHERE name=?").run(name).changes;
            return m.reply({ content: existed ? `🗑️ Tag \`${name}\` deleted.` : `❌ Tag \`${name}\` not found.` });
        }

        // ── +tag edit [name] [new content] (staff only) ───────────────────────
        if (sub === 'edit') {
            if (!isStaff(m.member, db)) return m.reply({ content: '❌ Staff only.' });
            const name    = args[1]?.toLowerCase();
            const content = args.slice(2).join(' ');
            if (!name || !content) return m.reply({ content: '❌ `+tag edit [name] [new content]`' });
            const existed = db.prepare("UPDATE tags SET content=? WHERE name=?").run(content, name).changes;
            return m.reply({ content: existed ? `✅ Tag \`${name}\` updated.` : `❌ Tag \`${name}\` not found.` });
        }

        // ── +tag [name] — send it ─────────────────────────────────────────────
        const name = sub; // sub holds args[0] which is the tag name
        const tag  = db.prepare("SELECT * FROM tags WHERE name=?").get(name);
        if (!tag) {
            return m.reply({ content: `❌ Tag \`${name}\` not found. See all tags with \`+tag list\`.` });
        }
        m.channel.send(tag.content);
        m.delete().catch(() => {});
    }
};