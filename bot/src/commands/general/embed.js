const branding = require('../../utils/branding');
const { isStaff } = require('../../utils/staffUtil');

module.exports = {
    name: 'embed',
    execute(m, args, c, db) {
        if (!isStaff(m.member, db)) return m.reply({ content: '❌ Staff only.' });

        // Parse: +embed "Title" "Description"
        const match = m.content.match(/\+embed\s+"([^"]+)"\s+"([^"]+)"/i);
        if (!match) return m.reply({ content: '❌ Usage: `+embed "Title" "Description"`' });

        const [, title, description] = match;
        m.channel.send({ embeds: [branding.createEmbed().setTitle(title).setDescription(description)] });
        m.delete().catch(() => {});
    }
};