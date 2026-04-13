/**
 * slashHandler.js — Loads all slash commands from src/slash/ and registers
 * them on client.slashCommands (Collection). Slash commands are separate
 * from prefix commands and live in their own directory tree.
 */

const fs   = require('fs');
const path = require('path');

module.exports = (client) => {
    const { Collection } = require('discord.js');
    client.slashCommands = new Collection();

    const slashDir = path.join(__dirname, '../slash');
    if (!fs.existsSync(slashDir)) return;

    fs.readdirSync(slashDir).forEach(dir => {
        const dirPath = path.join(slashDir, dir);
        if (!fs.statSync(dirPath).isDirectory()) return;

        fs.readdirSync(dirPath).filter(f => f.endsWith('.js')).forEach(file => {
            const cmd = require(path.join(dirPath, file));
            if (cmd?.data?.name) {
                client.slashCommands.set(cmd.data.name, cmd);
            }
        });
    });

    console.log(`[SlashHandler] Loaded ${client.slashCommands.size} slash command(s).`);
};
