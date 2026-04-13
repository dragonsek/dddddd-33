/**
 * deploy-commands.js — Register all slash commands with Discord.
 * Run once whenever you add/change/remove commands:
 *   node deploy-commands.js
 *
 * Set GUILD_ID in .env for guild-scoped instant deploy (dev).
 * Leave it blank to deploy globally (takes ~1 hour to propagate).
 */

require('dotenv').config();

const { REST, Routes } = require('discord.js');
const fs   = require('fs');
const path = require('path');

const commands = [];
const slashDir = path.join(__dirname, 'src/slash');

if (!fs.existsSync(slashDir)) {
    console.error('[Deploy] src/slash/ directory not found.');
    process.exit(1);
}

fs.readdirSync(slashDir).forEach(dir => {
    const dp = path.join(slashDir, dir);
    if (!fs.statSync(dp).isDirectory()) return;
    fs.readdirSync(dp).filter(f => f.endsWith('.js')).forEach(f => {
        const cmd = require(path.join(dp, f));
        if (cmd?.data?.toJSON) commands.push(cmd.data.toJSON());
    });
});

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_BOT_TOKEN);

(async () => {
    try {
        console.log(`[Deploy] Registering ${commands.length} slash command(s)...`);
        const guildId = process.env.DISCORD_GUILD_ID;
        const clientId = process.env.DISCORD_CLIENT_ID;

        if (!clientId) {
            console.error('[Deploy] DISCORD_CLIENT_ID missing from .env');
            process.exit(1);
        }

        let data;
        if (guildId) {
            data = await rest.put(Routes.applicationGuildCommands(clientId, guildId), { body: commands });
            console.log(`[Deploy] ✅ Registered ${data.length} commands to guild ${guildId}`);
        } else {
            data = await rest.put(Routes.applicationCommands(clientId), { body: commands });
            console.log(`[Deploy] ✅ Registered ${data.length} commands globally`);
        }
    } catch (err) {
        console.error('[Deploy] Failed:', err.message);
    }
})();
