const branding = require('../../utils/branding');
module.exports = {
    name: 'settings',
    execute(m, args, c, db) {
        if (!m.member.permissions.has('Administrator')) return;
        const vars = db.prepare("SELECT * FROM config WHERE key LIKE 'var_%'").all();
        const roles = db.prepare("SELECT * FROM config WHERE key LIKE 'role_%'").all();
        const e = branding.createEmbed().setTitle('⚙️ Server Settings')
            .addFields(
                { name: 'Variables', value: vars.map(v => '**' + v.key.replace('var_', '') + ':** ' + v.value).join('\n') || 'None' },
                { name: 'Roles', value: roles.map(r => '**' + r.key.replace('role_', '') + ':** <@&' + r.value + '>').join('\n') || 'None' }
            );
        m.reply({ embeds: [e] });
    }
};