const branding = require('../../utils/branding');

module.exports = {
    name: 'errors',
    execute(m) {
        const e = branding.createEmbed()
            .setTitle('🔴 Error Codes & Aliases')
            .addFields(
                {
                    name: '🔐 Authentication',
                    value: [
                        '`ERR_AUTH_FAILED` — Invalid credentials',
                        '`ERR_KEY_INVALID` — License key not found',
                        '`ERR_KEY_EXPIRED` — License key has expired',
                        '`ERR_KEY_BANNED` — Key is permanently banned',
                    ].join('\n'),
                    inline: false
                },
                {
                    name: '💻 Loader / Injection',
                    value: [
                        '`ERR_HWID_MISMATCH` — Hardware ID mismatch, open a ticket to reset',
                        '`ERR_UPDATE_REQUIRED` — Download the latest loader version',
                        '`ERR_GAME_CLOSED` — Launch the game before starting the loader',
                    ].join('\n'),
                    inline: false
                },
                {
                    name: '🛡️ Anti-Cheat',
                    value: [
                        '`ERR_BLOCKED` — Anti-cheat is blocking injection, check game settings',
                        '`ERR_VAC` — VAC secure mode detected, disable in launch options',
                    ].join('\n'),
                    inline: false
                },
                {
                    name: '⚙️ General',
                    value: [
                        '`ERR_OFFLINE` — Product is currently offline, check `+status`',
                        '`ERR_MAINTENANCE` — Temporary maintenance, try again shortly',
                        '`ERR_NO_PERMS` — Your plan does not include this feature',
                    ].join('\n'),
                    inline: false
                }
            );
        m.reply({ embeds: [e] });
    }
};