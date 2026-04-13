const branding = require('../../utils/branding');
const { isStaff } = require('../../utils/staffUtil');

module.exports = {
    name: 'gen',
    execute(m, args, c, db) {
        if (!isStaff(m.member, db)) return m.reply({ content: '❌ Staff only.' });

        const product  = args[0]?.toLowerCase();
        const duration = args[1];
        if (!product || !duration) return m.reply({ content: '❌ Usage: `+gen [product] [duration] [brand?]`\n> Example: `+gen rust 30days`' });

        const brand = args[2] || 'standard';
        const link  = `https://terminated.lol/purchase?product=${product}&duration=${encodeURIComponent(duration)}&brand=${brand}`;

        const e = branding.createEmbed()
            .setTitle('🔑 License Generator')
            .setDescription([
                `**Product:** \`${product.toUpperCase()}\``,
                `**Duration:** \`${duration}\``,
                `**Brand:** \`${brand}\``,
                '',
                `**Purchase Link:**`,
                `> ${link}`,
                '',
                '_Send this to the customer after payment confirmation._',
            ].join('\n'));
        m.reply({ embeds: [e] });
    }
};
