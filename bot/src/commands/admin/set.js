module.exports = { name: 'set', execute(m, args, c, db) {
        if (!m.member.permissions.has('Administrator')) return;
        if (!args[2]) return m.reply('❌ `+set [role/var] [name] [id]`');
        db.prepare("INSERT INTO config (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(`${args[0]}_${args[1]}`, args[2]);
        m.reply('✅ Saved.');
    }};