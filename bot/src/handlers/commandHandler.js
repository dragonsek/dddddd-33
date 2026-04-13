const fs   = require('fs');
const path = require('path');

module.exports = (client) => {
    const cmdDir = path.join(__dirname, '../commands');

    fs.readdirSync(cmdDir).forEach(dir => {
        const dirPath = path.join(cmdDir, dir);
        if (!fs.statSync(dirPath).isDirectory()) return;

        fs.readdirSync(dirPath).filter(f => f.endsWith('.js')).forEach(file => {
            const raw = require(path.join(dirPath, file));

            // Support files that export an array of commands (e.g. products.js)
            const cmds = Array.isArray(raw) ? raw : [raw];

            cmds.forEach(cmd => {
                if (!cmd.name) return;
                client.commands.set(cmd.name, cmd);
                // Register aliases so they resolve via client.commands.get()
                if (Array.isArray(cmd.aliases)) {
                    cmd.aliases.forEach(alias => client.commands.set(alias, cmd));
                }
            });
        });
    });
};