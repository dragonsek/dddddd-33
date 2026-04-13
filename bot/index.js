const { Client, GatewayIntentBits, Collection } = require('discord.js');
const fs   = require('fs');
require('./src/database/db');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.DirectMessages,
    ]
});

client.commands      = new Collection(); // prefix commands
client.slashCommands = new Collection(); // slash commands
client.aliases       = new Collection();
client.prefix        = process.env.PREFIX || '+';

require('./src/handlers/commandHandler')(client);
require('./src/handlers/slashHandler')(client);
require('./src/handlers/eventHandler')(client);

client.login(process.env.DISCORD_BOT_TOKEN);