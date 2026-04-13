const branding = require('../../utils/branding');

module.exports = {
    name: 'setup',
    execute(m) {
        if (!m.member.permissions.has('Administrator')) return;
        const e = branding.createEmbed()
            .setTitle('🛠️ Terminated.lol — Setup Guide')
            .setDescription([
                '**Step 1 — Store staff roles (highest → lowest rank):**',
                '`+set role owner <ID>`',
                '`+set role admin <ID>`',
                '`+set role moderator <ID>`',
                '`+set role support <ID>`',
                '',
                '**Step 2 — Store channel/category variables:**',
                '`+set var transcriptchannel <ID>` — Where ticket logs are sent',
                '`+set var bonuscategory <ID>` — Category with 1.75x point bonus',
                '`+set var staffannouncechannel <ID>` — Weekly top 5 announcement channel',
                '`+set var logchannel <ID>` — General server log channel',
                '',
                '**Step 3 — Optional bonus categories:**',
                '`+points bonus add <categoryId>` — Add a 1.75x bonus category',
                '`+points bonus set <categoryId> <mult>` — Custom multiplier',
                '',
                '**Step 4 — Post the ticket panel:**',
                '`+panel` — Post the ticket open button',
                '',
                '**Step 5 — Sync staff to DB:**',
                '`+staff save` — Scan all members and register staff in DB',
            ].join('\n'));
        m.reply({ embeds: [e] });
    }
};