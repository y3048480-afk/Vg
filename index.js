const activeRooms = new Map(); // userId -> channelId
const roomOwners = new Map();  // channelId -> userId
const pendingPlans = new Map(); // planId -> { plan, requesterId, roomId }

async function openPrivateBuildRoom(interaction) {
  const { guild, user } = interaction;

  if (activeRooms.has(user.id)) {
    const existingId = activeRooms.get(user.id);
    return interaction.reply({
      content: `⚠️ لديك غرفة مفتوحة بالفعل: <#${existingId}>`,
      ephemeral: true,
    });
  }

  const categoryId = process.env.BUILD_CATEGORY_ID || null;
  const channel = await guild.channels.create({
    name: `build-${user.username.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 16) || user.id}`,
    type: ChannelType.GuildText,
    parent: categoryId,
    permissionOverwrites: [
      { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
      {
        id: user.id,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.ReadMessageHistory,
          PermissionFlagsBits.AttachFiles,
        ],
      },
      {
        id: interaction.client.user.id,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.ManageChannels,
        ],
      },
    ],
  });

  activeRooms.set(user.id, channel.id);
  roomOwners.set(channel.id, user.id);

  const welcomeEmbed = new EmbedBuilder()
    .setColor(0x6c5ce7)
    .setTitle('🛠️ غرفة بناء السيرفر الخاصة')
    .setDescription(
      `أهلاً <@${user.id}>! هنا تقدر تبني سيرفرك بخصوصية تامة.\n\n` +
      `• استخدم \`/بناء\` (مع أو بدون صورة مخطط)\n` +
      `• استخدم \`/قالب\` أو \`/استيراد\`\n` +
      `• لا يتم تنفيذ أي شيء إلا بعد ضغط **موافق**\n` +
      `• بعد انتهاء البناء ستُغلق الغرفة تلقائياً خلال ثوانٍ.`
    );

  const closeRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`close_room_${channel.id}`)
      .setLabel('🔒 إنهاء وإغلاق الغرفة')
      .setStyle(ButtonStyle.Secondary)
  );

  await channel.send({ content: `<@${user.id}>`, embeds: [welcomeEmbed], components: [closeRow] });
  await interaction.reply({ content: `✅ تم فتح غرفتك الخاصة: <#${channel.id}>`, ephemeral: true });
}

async function closePrivateRoom(guild, channelId, reason = 'تم إنهاء جلسة البناء') {
  const ownerId = roomOwners.get(channelId);
  if (ownerId) activeRooms.delete(ownerId);
  roomOwners.delete(channelId);

  const ch = guild.channels.cache.get(channelId) || (await guild.channels.fetch(channelId).catch(() => null));
  if (ch) await ch.delete(reason).catch(() => null);
}
