const branding = require('../../utils/branding');

module.exports = {
    name: 'help',
    execute(m) {

        // ── Embed 1: Support Tools ────────────────────────────────────────────
        const e1 = branding.createEmbed()
            .setTitle('Terminated.lol Help')
            .setDescription('**Prefix:** `+` • Staff and above for most support tools.')
            .addFields(
                {
                    name: 'Support Tools',
                    value: [
                        '`+check [user]` — View staff points, warns, and promo/demo history.',
                        '`+roles` — View saved roles and see what is Not Set.',
                        '`+variables` — View saved variables (ticketcategory / transcriptchannel / staffchat).',
                        '`+close` — Close the current ticket.',
                        '`+staff [daily/weekly/lifetime] [page]` — View staff contribution leaderboard.',
                        '`+staff top5 [daily/weekly/lifetime]` — Quick top 5 for a period.',
                        '`+staff rewards` — Top 5 daily/weekly/lifetime + possible demotions (0 weekly).',
                        '`+staff info` — Explain how staff points and resets work.',
                        '`+rep @user` — **(Staff only)** Give a staff member +10 contribution points (5m cooldown).',
                        '`+plusrep @user` — Give any staff member +5 community rep (24h cooldown per target).',
                        '`+embed "Title" "Description"` — Post a themed embed with your text.',
                        '`+errors` — Guide to available error codes.',
                        '`+ping` — Check bot response speed.',
                    ].join('\n'),
                    inline: false
                },
                {
                    name: 'Products & Info',
                    value: [
                        '`+status` — Check current product status.',
                        '`+fortnite` `+rust` `+cs2` `+eft` `+r6` `+apex` — Purchase links.',
                        '`+monoauth` `+melonapi` — API & auth products.',
                        '`+reseller` `+loader` `+unbranded` — Reseller & white-label options.',
                        '`+gen [product] [duration] [brand?]` — Build a purchase link (staff only).',
                    ].join('\n'),
                    inline: false
                },
                {
                    name: 'Leave of Absence',
                    value: [
                        '`+loa YYYY-MM-DD [reason]` — Set your LOA end date.',
                        '`+loa return` — Cancel your active LOA.',
                    ].join('\n'),
                    inline: false
                }
            );

        // ── Embed 2: Tickets ──────────────────────────────────────────────────
        const e2 = branding.createEmbed()
            .addFields(
                {
                    name: 'Ticket Tools',
                    value: [
                        '`+claim` — Claim the current ticket.',
                        '`+unclaim` — Unclaim the current ticket.',
                        '`+close` — Save transcript and close ticket.',
                        '`+add @user` / `+remove @user` — Add/remove user from ticket.',
                        '`+rename [name]` — Rename the ticket channel.',
                        '`+transcript` — Generate an HTML transcript.',
                        '`+tag [name]` — Send a saved response tag.',
                    ].join('\n'),
                    inline: false
                },
                {
                    name: 'Utility',
                    value: [
                        '`+ping` — Check bot latency.',
                        '`+uptime` — Check bot uptime.',
                        '`+userinfo [@user]` — View user details.',
                        '`+botinfo` — View bot information.',
                    ].join('\n'),
                    inline: false
                },
                {
                    name: 'Admin Commands',
                    value: 'For admin-only tools, use `+adminhelp`.',
                    inline: false
                }
            );

        m.reply({ embeds: [e1] });
        m.channel.send({ embeds: [e2] });
    }
};