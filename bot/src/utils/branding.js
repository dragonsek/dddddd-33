const { EmbedBuilder } = require('discord.js');
const BRAND_CONFIG = {
    color: 0x2B2D31,
    footerText: 'Terminated.lol • 2026',
    bannerUrl: 'https://cdn.discordapp.com/attachments/1491564911699038258/1492154899037814915/1000003425.png?ex=69da4d0a&is=69d8fb8a&hm=288b9d4634f8fae667f4ce88c6e5db8a5ca964e5470ceb1d229edd25495d158f&' // <-- TADY PAK VLOŽ ODKAZ NA OBRÁZEK
};
module.exports.createEmbed = () => {
    const embed = new EmbedBuilder().setColor(BRAND_CONFIG.color).setFooter({ text: BRAND_CONFIG.footerText }).setTimestamp();
    if (BRAND_CONFIG.bannerUrl && BRAND_CONFIG.bannerUrl !== 'https://cdn.discordapp.com/attachments/1491564911699038258/1492139377537716264/1000003425.png?ex=69da3e96&is=69d8ed16&hm=de1a73e226f1eb2eeefa2b8b895c330c7b2d632d02206a1a63d7abc1f5223a8d&') {
        embed.setImage(BRAND_CONFIG.bannerUrl);
    }
    return embed;
};