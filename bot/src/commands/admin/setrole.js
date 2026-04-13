const { EmbedBuilder } = require('discord.js');

module.exports = {
    name: 'setrole',
    description: 'Set a user’s role in the database (admin|staff|user)',
    async execute(msg, args, client, db, pg) {
        // Permission check: Only Discord administrators can use this
        if (!msg.member.permissions.has('Administrator')) {
            return msg.reply('❌ You don’t have permission to use this command.');
        }

        const target = msg.mentions.users.first();
        const role = args[1]?.toLowerCase();

        if (!target || !role) {
            return msg.reply('❌ Usage: `+setrole @user [admin|staff|user]`');
        }

        const validRoles = ['admin', 'staff', 'user'];
        if (!validRoles.includes(role)) {
            return msg.reply(`❌ Invalid role. Valid roles: ${validRoles.join(', ')}`);
        }

        try {
            // Update the PostgreSQL database
            const res = await pg.query(
                `UPDATE users SET role = $1 WHERE discord_id = $2 RETURNING id`,
                [role, target.id]
            );

            if (res.rowCount === 0) {
                return msg.reply('❌ User not found in database. They must log in to the website at least once.');
            }

            const embed = new EmbedBuilder()
                .setTitle('👤 Role Updated')
                .setDescription(`Successfully set role for **${target.username}** to \`${role}\`.`)
                .addFields(
                  { name: 'Discord ID', value: target.id, inline: true },
                  { name: 'DB ID', value: String(res.rows[0].id), inline: true }
                )
                .setColor(role === 'admin' ? 'Red' : (role === 'staff' ? 'Blue' : 'Grey'))
                .setTimestamp();

            msg.reply({ embeds: [embed] });
        } catch (err) {
            console.error('❌ Error setting user role:', err);
            msg.reply('❌ An error occurred while updating the database.');
        }
    }
};
