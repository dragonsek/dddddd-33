const axios = require('axios');

const DISCORD_API = 'https://discord.com/api/v10';

function headers() {
    return { Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}` };
}

/**
 * Send a DM to a Discord user
 * @param {string} discordId
 * @param {string|object} content - string or { embeds: [...] }
 */
async function sendDM(discordId, content) {
    try {
        // 1. Open DM channel
        const channelRes = await axios.post(
            `${DISCORD_API}/users/@me/channels`,
            { recipient_id: discordId },
            { headers: headers() }
        );
        const channelId = channelRes.data.id;

        // 2. Send message
        const payload = typeof content === 'string'
            ? { content }
            : content;

        await axios.post(
            `${DISCORD_API}/channels/${channelId}/messages`,
            payload,
            { headers: headers() }
        );

        return true;
    } catch (err) {
        console.error(`[discord] Failed to DM ${discordId}:`, err?.response?.data || err.message);
        return false;
    }
}

/**
 * Send license key via DM after purchase
 * @param {string} discordId
 * @param {{ key: string, product: string, expires: string|null }} info
 */
async function sendKeyDM(discordId, info) {
    const expiryStr = info.expires
        ? `<t:${Math.floor(new Date(info.expires).getTime() / 1000)}:R>`
        : '**Lifetime**';

    return sendDM(discordId, {
        embeds: [{
            title: '🔑 Your License Key',
            description:
                `Thank you for your purchase!\n\n` +
                `**Product:** ${info.product}\n` +
                `**Key:** \`${info.key}\`\n` +
                `**Expires:** ${expiryStr}\n\n` +
                `Download the loader at **terminated.lol**`,
            color: 0xCC2222,
            footer: { text: 'Terminated.lol • Do not share your key' },
            timestamp: new Date().toISOString(),
        }],
    });
}

/**
 * Get a guild member's roles
 */
async function getMember(guildId, discordId) {
    try {
        const res = await axios.get(
            `${DISCORD_API}/guilds/${guildId}/members/${discordId}`,
            { headers: headers() }
        );
        return res.data;
    } catch {
        return null;
    }
}

/**
 * Add a role to a guild member
 */
async function addRole(guildId, discordId, roleId) {
    try {
        await axios.put(
            `${DISCORD_API}/guilds/${guildId}/members/${discordId}/roles/${roleId}`,
            {},
            { headers: headers() }
        );
        return true;
    } catch (err) {
        console.error('[discord] addRole error:', err?.response?.data || err.message);
        return false;
    }
}

/**
 * Remove a role from a guild member
 */
async function removeRole(guildId, discordId, roleId) {
    try {
        await axios.delete(
            `${DISCORD_API}/guilds/${guildId}/members/${discordId}/roles/${roleId}`,
            { headers: headers() }
        );
        return true;
    } catch (err) {
        console.error('[discord] removeRole error:', err?.response?.data || err.message);
        return false;
    }
}

module.exports = { sendDM, sendKeyDM, getMember, addRole, removeRole };
