const branding = require('../../utils/branding');

module.exports = {
    name: 'adminhelp',
    aliases: ['ahelp'],
    execute(m) {
        if (!m.member.permissions.has('Administrator')) return;

        // ── Embed 1: Setup & Staff Controls ──────────────────────────────────
        const e1 = branding.createEmbed()
            .setTitle('Terminated.lol Admin Commands')
            .setDescription('**Prefix:** `+` • Admin-only tools for configuration and management.')
            .addFields(
                {
                    name: 'Setup & IDs',
                    value: [
                        '`+setup` — Guided wizard to store roles and variables.',
                        '`+set role [name] [id]` — Store a Discord role ID (e.g. Owner → Support).',
                        '`+set var [name] [id]` — Store IDs like `transcriptchannel`, `staffannouncechannel`, `bonuscategory`.',
                        '`+settings` — View all saved roles and variables.',
                    ].join('\n'),
                    inline: false
                },
                {
                    name: 'Staff Controls',
                    value: [
                        '`+staff save` — Rescan all members and sync staff roles to DB.',
                        '`+warn @user [reason]` / `+warn delete @user [warnId]` — Manage staff warnings.',
                        '`+promo @user [role] [reason]` / `+demo @user [role] [reason]` — Move staff one step in the hierarchy.',
                        '`+rolelog delete @user [actionId]` — Remove an incorrect promo/demo log.',
                        '`+rolelog clear @user` — Clear all role change logs for a user.',
                        '`+rolelog promo/demo @user [role]` — Add a manual log entry (no role change).',
                        '`+staff set @user [period] [amount]` — Manually set contribution points.',
                        '`+staff reset @user [period/all]` — Reset contribution points.',
                        '`+staff daily reset` / `+staff weekly reset` — Force a period reset.',
                        '`+addpoints @user [amount]` / `+removepoints @user [amount]` — Quick point adjustments.',
                    ].join('\n'),
                    inline: false
                }
            );

        // ── Embed 2: Points, Tickets, Backups ────────────────────────────────
        const e2 = branding.createEmbed()
            .addFields(
                {
                    name: 'Points & Bonuses',
                    value: [
                        '`+points bonus add [categoryId]` — Add a bonus category (default 1.75x).',
                        '`+points bonus remove [categoryId]` — Remove a bonus category.',
                        '`+points bonus set [categoryId] [mult]` — Set category multiplier.',
                        '`+points bonus view` — List all bonus categories.',
                        '`+points special set [amount]` — Set a flat per-message bonus.',
                    ].join('\n'),
                    inline: false
                },
                {
                    name: 'Ticket & Messaging',
                    value: [
                        '`+panel` — Post the ticket select panel.',
                        '`+purge [amount]` — Bulk delete up to 100 messages.',
                        '`+announce #channel [text]` — Send an announcement embed.',
                        '`+slowmode [seconds]` — Set channel slowmode.',
                    ].join('\n'),
                    inline: false
                },
                {
                    name: 'Product Status',
                    value: [
                        '`+statusboard` — Post the **interactive** live status panel with dropdown picker.',
                        '`+status [product] [online/offline/maintenance] [note?]` — Quick inline update.',
                        '`+status` — View current status for all products.',
                    ].join('\n'),
                    inline: false
                },
                {
                    name: 'Product Management',
                    value: [
                        '`+product list` — View all products (active + disabled).',
                        '`+product add [name] [emoji] [url]` — Add a new product.',
                        '`+product edit [name] [emoji|url|desc] [value]` — Edit a product field.',
                        '`+product disable [name]` — Hide product from status board + listing.',
                        '`+product enable [name]` — Re-enable a disabled product.',
                        '`+product remove [name]` — Permanently delete a product.',
                    ].join('\n'),
                    inline: false
                },
                {
                    name: 'Backups',
                    value: [
                        '`+backup` — Snapshot all channel/category names and positions.',
                        '`+restorebackup` — View safety notice before attempting a restore.',
                    ].join('\n'),
                    inline: false
                },
                {
                    name: 'Public Commands (Staff)',
                    value: [
                        '`+roster` — Show all active staff grouped by role with last-seen and LOA status.',
                        '`+tag add [name] [content]` — Add a canned response tag.',
                        '`+tag del [name]` — Delete a tag.',
                        '`+tag list` — List all saved tags.',
                    ].join('\n'),
                    inline: false
                }
            );

        m.reply({ embeds: [e1] });
        m.channel.send({ embeds: [e2] });
    }
};
