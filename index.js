require('dotenv').config();
const {
  Client,
  GatewayIntentBits,
  ChannelType,
  PermissionFlagsBits,
  PermissionsBitField,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  AttachmentBuilder,
  Events,
} = require('discord.js');

const { PRESETS } = require('./plans/presets');
const { generatePlanFromRequest, validatePlan } = require('./services/planner');
const { publishSetupPanels } = require('./services/panels');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

const activeRooms = new Map();   // userId -> channelId
const roomOwners = new Map();    // channelId -> userId
const pendingPlans = new Map();  // planId -> { plan, requesterId, roomId }
const lastApprovedPlan = new Map(); // guildId -> plan

// تحويل أسماء الصلاحيات إلى BitField
function resolvePermissions(permNames = []) {
  const valid = [];
  for (const name of permNames) {
    if (PermissionFlagsBits[name] !== undefined) {
      valid.push(PermissionFlagsBits[name]);
    }
  }
  return new PermissionsBitField(valid);
}

// بناء Embed معاينة الخطة + أزرار الموافقة/الإلغاء
function buildPlanMessage(plan, planId, requester) {
  const rolesText =
    (plan.roles || [])
      .map((r) => `• **${r.name}** (${r.color || '#95a5a6'}) — \`${(r.permissions || []).join(', ') || 'عادي'}\``)
      .join('\n') || 'لا توجد رتب';

  const catsText =
    (plan.categories || [])
      .map((cat) => {
        const chs = (cat.channels || [])
          .map((c) => {
            const icon = c.type === 'voice' ? '🔊' : '💬';
            const ovCount = (c.overwrites || []).length;
            return `  ${icon} ${c.name}${ovCount ? ` *(${ovCount} صلاحية)*` : ''}`;
          })
          .join('\n');
        return `**📂 ${cat.name}**\n${chs}`;
      })
      .join('\n\n') || 'لا توجد كاتيجوريات';

  const embed = new EmbedBuilder()
    .setColor(0x6c5ce7)
    .setTitle('📋 خطة بناء السيرفر المقترحة')
    .setDescription(`${plan.summary || 'خطة جاهزة'}\n\n**⚠️ لن يتم تنفيذ أي شيء إلا بعد موافقتك.**`)
    .addFields(
      { name: '🎭 الرتب والصلاحيات', value: rolesText.slice(0, 1024) },
      { name: '🗂️ الكاتيجوريات والرومات', value: catsText.slice(0, 1024) }
    )
    .setFooter({ text: `طلب بواسطة: ${requester.username}` });

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`approve_${planId}`)
      .setLabel('✅ موافق نفّذ الخطة')
      .setStyle(ButtonStyle.Success),
    new ButtonBuilder()
      .setCustomId(`cancel_${planId}`)
      .setLabel('❌ إلغاء')
      .setStyle(ButtonStyle.Danger)
  );

  return { embeds: [embed], components: [row] };
}

// تنفيذ الخطة فعليًا بعد الموافقة
async function executePlan(guild, plan, requesterTag) {
  const roleMap = new Map();
  roleMap.set('@everyone', guild.roles.everyone.id);

  for (const r of plan.roles || []) {
    const createdRole = await guild.roles.create({
      name: r.name,
      color: r.color || '#95a5a6',
      hoist: Boolean(r.hoist),
      permissions: resolvePermissions(r.permissions),
      reason: `بناء سيرفر بواسطة ${requesterTag}`,
    });
    roleMap.set(r.name, createdRole.id);
  }

  let channelCount = 0;
  for (const cat of plan.categories || []) {
    const createdCat = await guild.channels.create({
      name: cat.name,
      type: ChannelType.GuildCategory,
    });

    for (const ch of cat.channels || []) {
      const permissionOverwrites = [];

      for (const ov of ch.overwrites || []) {
        const targetId = roleMap.get(ov.target);
        if (!targetId) continue;

        const allow = (ov.allow || []).map((p) => PermissionFlagsBits[p]).filter((v) => v !== undefined);
        const deny = (ov.deny || []).map((p) => PermissionFlagsBits[p]).filter((v) => v !== undefined);

        permissionOverwrites.push({ id: targetId, allow, deny });
      }

      await guild.channels.create({
        name: ch.name,
        type: ch.type === 'voice' ? ChannelType.GuildVoice : ChannelType.GuildText,
        parent: createdCat.id,
        permissionOverwrites,
      });
      channelCount++;
    }
  }

  return {
    rolesCount: (plan.roles || []).length,
    categoriesCount: (plan.categories || []).length,
    channelCount,
  };
}

// فتح غرفة خاصة مؤقتة
async function openPrivateBuildRoom(interaction) {
  const { guild, user } = interaction;

  if (activeRooms.has(user.id)) {
    const existingId = activeRooms.get(user.id);
    return interaction.reply({
      content: `⚠️ لديك غرفة مفتوحة بالفعل: <#${existingId}>`,
      ephemeral: true,
    });
  }

  const safeName = user.username.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 16) || user.id;
  const channel = await guild.channels.create({
    name: `build-${safeName}`,
    type: ChannelType.GuildText,
    parent: process.env.BUILD_CATEGORY_ID || null,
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
      `• \`/بناء\` لتوليد خطة بالذكاء الاصطناعي (مع أو بدون صورة مخطط)\n` +
      `• \`/قالب\` لتحميل قالب جاهز\n` +
      `• \`/استيراد\` و \`/تصدير\` لملفات JSON\n` +
      `• \`/اغلاق\` لإغلاق الغرفة يدويًا`
    );

  const closeRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`close_room_${channel.id}`)
      .setLabel('🔒 إنهاء وإغلاق الغرفة')
      .setStyle(ButtonStyle.Secondary)
  );

  await channel.send({ content: `<@${user.id}>`, embeds: [welcomeEmbed], components: [closeRow] });
  return interaction.reply({ content: `✅ تم فتح غرفتك الخاصة: <#${channel.id}>`, ephemeral: true });
}

// إغلاق غرفة البناء الخاصة
async function closePrivateRoom(guild, channelId, reason = 'تم إنهاء جلسة البناء') {
  const ownerId = roomOwners.get(channelId);
  if (ownerId) activeRooms.delete(ownerId);
  roomOwners.delete(channelId);

  const ch = guild.channels.cache.get(channelId) || (await guild.channels.fetch(channelId).catch(() => null));
  if (ch) await ch.delete(reason).catch(() => null);
}

client.once(Events.ClientReady, (c) => {
  console.log(`✅ البوت جاهز: ${c.user.tag}`);
});

client.on(Events.InteractionCreate, async (interaction) => {
  try {
    // 1) أوامر السلاش
    if (interaction.isChatInputCommand()) {
      const { commandName } = interaction;

      if (commandName === 'بانال') {
        const panelEmbed = new EmbedBuilder()
          .setColor(0x6c5ce7)
          .setTitle('🏗️ لوحة بناء السيرفرات الذكية')
          .setDescription(
            'افتح غرفة خاصة بك للتخطيط وبناء السيرفر مع الذكاء الاصطناعي، ' +
            'ولن يتم تنفيذ أي تعديل في السيرفر إلا بعد موافقتك الصريحة.'
          );

        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId('open_build_room')
            .setLabel('🛠️ فتح غرفة بناء خاصة')
            .setStyle(ButtonStyle.Primary)
        );

        return interaction.reply({ embeds: [panelEmbed], components: [row] });
      }

      // التحقق أن باقي الأوامر داخل غرفة صاحبها الخاصة
      const ownerId = roomOwners.get(interaction.channelId);
      if (commandName !== 'اغلاق' && ownerId !== interaction.user.id) {
        return interaction.reply({
          content: '⚠️ استخدم هذا الأمر داخل غرفتك الخاصة بعد فتحها من `/بانال`.',
          ephemeral: true,
        });
      }

      if (commandName === 'اغلاق') {
        if (ownerId && ownerId !== interaction.user.id) {
          return interaction.reply({ content: '❌ هذه الغرفة ليست لك.', ephemeral: true });
        }
        await interaction.reply({ content: '🔒 جاري إغلاق الغرفة...', ephemeral: true });
        return closePrivateRoom(interaction.guild, interaction.channelId, 'إغلاق بطلب المستخدم');
      }

      if (commandName === 'بناء') {
        const description = interaction.options.getString('الوصف', true);
        const attachment = interaction.options.getAttachment('مخطط');
        await interaction.deferReply();

        const plan = await generatePlanFromRequest(description, attachment);
        const planId = `${interaction.guild.id}-${Date.now()}`;
        pendingPlans.set(planId, {
          plan,
          requesterId: interaction.user.id,
          roomId: interaction.channelId,
        });

        const payload = buildPlanMessage(plan, planId, interaction.user);
        return interaction.editReply(payload);
      }

      if (commandName === 'قالب') {
        const key = interaction.options.getString('النوع', true);
        const preset = PRESETS[key];
        if (!preset) {
          return interaction.reply({ content: '❌ القالب غير موجود.', ephemeral: true });
        }

        const planId = `${interaction.guild.id}-${Date.now()}`;
        pendingPlans.set(planId, {
          plan: preset,
          requesterId: interaction.user.id,
          roomId: interaction.channelId,
        });

        const payload = buildPlanMessage(preset, planId, interaction.user);
        return interaction.reply(payload);
      }

      if (commandName === 'تصدير') {
        const plan = lastApprovedPlan.get(interaction.guild.id);
        if (!plan) {
          return interaction.reply({ content: '⚠️ لا توجد خطة معتمدة لتصديرها بعد.', ephemeral: true });
        }

        const file = new AttachmentBuilder(Buffer.from(JSON.stringify(plan, null, 2)), {
          name: 'server-plan.json',
        });
        return interaction.reply({ content: '📦 تم تصدير آخر خطة معتمدة:', files: [file] });
      }

      if (commandName === 'استيراد') {
        const attachment = interaction.options.getAttachment('ملف', true);
        await interaction.deferReply();

        const res = await fetch(attachment.url);
        const rawText = await res.text();
        const parsed = JSON.parse(rawText);
        const errMsg = validatePlan(parsed);
        if (errMsg) {
          return interaction.editReply(`❌ ملف غير صالح: ${errMsg}`);
        }

        const planId = `${interaction.guild.id}-${Date.now()}`;
        pendingPlans.set(planId, {
          plan: parsed,
          requesterId: interaction.user.id,
          roomId: interaction.channelId,
        });

        const payload = buildPlanMessage(parsed, planId, interaction.user);
        return interaction.editReply(payload);
      }
    }

    // 2) الأزرار
    if (interaction.isButton()) {
      if (interaction.customId === 'open_build_room') {
        if (!interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
          return interaction.reply({
            content: '❌ يتطلب فتح غرفة البناء صلاحية **Administrator**.',
            ephemeral: true,
          });
        }
        return openPrivateBuildRoom(interaction);
      }

      if (interaction.customId.startsWith('close_room_')) {
        const roomId = interaction.customId.replace('close_room_', '');
        const ownerId = roomOwners.get(roomId);
        if (ownerId && ownerId !== interaction.user.id) {
          return interaction.reply({ content: '❌ فقط صاحب الغرفة يمكنه إغلاقها.', ephemeral: true });
        }
        await interaction.update({ content: '🔒 جاري إغلاق الغرفة...', embeds: [], components: [] });
        return closePrivateRoom(interaction.guild, roomId, 'إغلاق عبر الزر');
      }

      if (interaction.customId.startsWith('publish_panels_')) {
        const roomId = interaction.customId.replace('publish_panels_', '');
        const ownerId = roomOwners.get(roomId);
        if (ownerId && ownerId !== interaction.user.id) {
          return interaction.reply({ content: '❌ فقط صاحب الطلب يمكنه نشر اللوحات.', ephemeral: true });
        }
        const published = await publishSetupPanels(interaction.guild);
        return interaction.reply({
          content: published.length
            ? `📌 تم نشر اللوحات في: ${published.join('، ')}`
            : '⚠️ لم يتم العثور على رومات مناسبة لنشر اللوحات.',
          ephemeral: true,
        });
      }

      const isApprove = interaction.customId.startsWith('approve_');
      const isCancel = interaction.customId.startsWith('cancel_');
      if (!isApprove && !isCancel) return;

      const planId = interaction.customId.replace('approve_', '').replace('cancel_', '');
      const saved = pendingPlans.get(planId);
      if (!saved) {
        return interaction.reply({ content: '⚠️ هذه الخطة منتهية أو تم التعامل معها.', ephemeral: true });
      }
      if (interaction.user.id !== saved.requesterId) {
        return interaction.reply({ content: '❌ فقط صاحب الطلب يمكنه الموافقة أو الإلغاء.', ephemeral: true });
      }

      pendingPlans.delete(planId);

      if (isCancel) {
        return interaction.update({
          content: '🛑 تم إلغاء الخطة ولم يتم تغيير أي شيء في السيرفر.',
          embeds: [],
          components: [],
        });
      }

      await interaction.update({
        content: '🚀 تم أخذ الإذن! جاري إنشاء الرتب والرومات وضبط الصلاحيات...',
        embeds: [],
        components: [],
      });

      const stats = await executePlan(interaction.guild, saved.plan, interaction.user.tag);
      lastApprovedPlan.set(interaction.guild.id, saved.plan);

      const panelRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`publish_panels_${interaction.channelId}`)
          .setLabel('📌 نشر لوحات القوانين والترحيب')
          .setStyle(ButtonStyle.Primary)
      );

      await interaction.followUp({
        content:
          `✅ **تم بناء السيرفر بنجاح!**\n` +
          `• الرتب: **${stats.rolesCount}** | الكاتيجوريات: **${stats.categoriesCount}** | الرومات: **${stats.channelCount}**\n` +
          `⏳ ستُغلق الغرفة تلقائياً خلال **25 ثانية** (أو اضغط الزر لنشر اللوحات أولاً).`,
        components: [panelRow],
      });

      setTimeout(() => {
        closePrivateRoom(interaction.guild, interaction.channelId, 'إغلاق تلقائي بعد اكتمال البناء');
      }, 25_000);
    }
  } catch (err) {
    console.error(err);
    const msg = `❌ حدث خطأ: ${err.message || 'غير معروف'}`;
    if (interaction.deferred || interaction.replied) {
      await interaction.followUp({ content: msg, ephemeral: true }).catch(() => null);
    } else {
      await interaction.reply({ content: msg, ephemeral: true }).catch(() => null);
    }
  }
});

process.on('unhandledRejection', (err) => console.error('Unhandled Rejection:', err));
process.on('uncaughtException', (err) => console.error('Uncaught Exception:', err));

client.login(process.env.DISCORD_TOKEN);
