const { EmbedBuilder, ChannelType } = require('discord.js');

function findBestChannel(guild, keywords = []) {
  const textChannels = guild.channels.cache.filter((c) => c.type === ChannelType.GuildText);
  for (const key of keywords) {
    const found = textChannels.find((c) => c.name.includes(key));
    if (found) return found;
  }
  return textChannels.first() || null;
}

async function publishSetupPanels(guild) {
  const rulesChannel = findBestChannel(guild, ['قوانين', 'rules', 'معلومات']);
  const welcomeChannel = findBestChannel(guild, ['عام', 'ترحيب', 'welcome', 'chat']);

  const published = [];

  if (rulesChannel) {
    const rulesEmbed = new EmbedBuilder()
      .setColor(0x6c5ce7)
      .setTitle('📜 قوانين السيرفر')
      .setDescription(
        '1. احترام جميع الأعضاء والالتزام بالذوق العام.\n' +
        '2. ممنوع السبام أو نشر الروابط غير المصرح بها.\n' +
        '3. الالتزام بتخصص كل روم.'
      );
    await rulesChannel.send({ embeds: [rulesEmbed] });
    published.push(`<#${rulesChannel.id}>`);
  }

  if (welcomeChannel) {
    const welcomeEmbed = new EmbedBuilder()
      .setColor(0x00b894)
      .setTitle('👋 أهلاً بك في السيرفر')
      .setDescription('تم تجهيز السيرفر بنجاح. اقرأ القوانين وابدأ التفاعل معنا.');
    await welcomeChannel.send({ embeds: [welcomeEmbed] });
    published.push(`<#${welcomeChannel.id}>`);
  }

  return published;
}

module.exports = { publishSetupPanels };
