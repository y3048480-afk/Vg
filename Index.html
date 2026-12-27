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
} = require('discord.js');
const { GoogleGenAI, Type } = require('@google/genai');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// تخزين الخطط المؤقتة بانتظار موافقة المستخدم
const pendingPlans = new Map();

// تحويل أسماء الصلاحيات النصية إلى BitField في discord.js
function resolvePermissions(permNames = []) {
  const valid = [];
  for (const name of permNames) {
    if (PermissionFlagsBits[name] !== undefined) {
      valid.push(PermissionFlagsBits[name]);
    }
  }
  return new PermissionsBitField(valid);
}

// هيكل الـ JSON اللي لازم الذكاء الاصطناعي يرجعه
const serverPlanSchema = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING, description: 'ملخص قصير للخطة بالعربي' },
    roles: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          color: { type: Type.STRING, description: 'Hex color like #6c5ce7' },
          hoist: { type: Type.BOOLEAN },
          permissions: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'مثل: ManageMessages, KickMembers, BanMembers, Administrator, ViewChannel, SendMessages',
          },
        },
        required: ['name', 'color'],
      },
    },
    categories: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          channels: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                type: { type: Type.STRING, description: 'text أو voice' },
                overwrites: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      target: { type: Type.STRING, description: 'اسم الرتبة أو @everyone' },
                      allow: { type: Type.ARRAY, items: { type: Type.STRING } },
                      deny: { type: Type.ARRAY, items: { type: Type.STRING } },
                    },
                    required: ['target'],
                  },
                },
              },
              required: ['name', 'type'],
            },
          },
        },
        required: ['name', 'channels'],
      },
    },
  },
  required: ['summary', 'roles', 'categories'],
};

client.once('ready', () => {
  console.log(`✅ البوت جاهز ويعمل باسم: ${client.user.tag}`);
});

// أمر الاستدعاء: !ابني [وصف السيرفر]
client.on('messageCreate', async (message) => {
  if (message.author.bot || !message.guild) return;
  if (!message.content.startsWith('!ابني')) return;

  // التحقق من صلاحية المستخدم
  if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
    return message.reply('❌ لازم يكون عندك صلاحية **Administrator** عشان تطلب بناء السيرفر.');
  }

  const userRequest = message.content.replace('!ابني', '').trim();
  if (!userRequest) {
    return message.reply('اكتب وصف السيرفر بعد الأمر، مثال:\n`!ابني سيرفر ألعاب وتواصل مع رتبة إدارة ومشرف وأعضاء، وروم قوانين للقراءة فقط وروم إدارة مخفي عن الأعضاء`');
  }

  const waitMsg = await message.reply('⏳ جاري إعداد خطة السيرفر والرتب والصلاحيات... انتظر لحظة.');

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `المستخدم يريد بناء سيرفر ديسكورد بالطلب التالي:\n"${userRequest}"\n
      صمّم خطة احترافية بالعربي تشمل:
      1) الرتب (roles) بألوان متناسقة وصلاحيات discord.js الصحيحة.
      2) الكاتيجوريات والرومات (text أو voice).
      3) صلاحيات كل روم (overwrites) لتحديد من يرى الروم (ViewChannel) ومن يكتب (SendMessages) ومن يتكلم (Connect)، باستخدام @everyone أو أسماء الرتب التي أنشأتها بالضبط.
      استخدم فقط أسماء صلاحيات discord.js الرسمية بالإنجليزية في حقول permissions/allow/deny.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: serverPlanSchema,
      },
    });

    const plan = JSON.parse(response.text);
    const planId = `${message.guild.id}-${Date.now()}`;
    pendingPlans.set(planId, { plan, requesterId: message.author.id });

    // تجهيز رسالة عرض الخطة بالعربي
    const rolesText = plan.roles
      .map((r) => `• **${r.name}** (${r.color}) — صلاحيات: \`${(r.permissions || []).join(', ') || 'عادي'}\``)
      .join('\n') || 'لا توجد رتب';

    const catsText = plan.categories
      .map((cat) => {
        const chs = cat.channels
          .map((c) => {
            const icon = c.type === 'voice' ? '🔊' : '💬';
            const ovCount = (c.overwrites || []).length;
            return `  ${icon} ${c.name} ${ovCount ? `*(${ovCount} قاعدة صلاحيات)*` : ''}`;
          })
          .join('\n');
        return `**📂 ${cat.name}**\n${chs}`;
      })
      .join('\n\n');

    const embed = new EmbedBuilder()
      .setColor(0x6c5ce7)
      .setTitle('📋 خطة بناء السيرفر المقترحة')
      .setDescription(`${plan.summary}\n\n**⚠️ لن يتم تنفيذ أي شيء إلا بعد موافقتك بالأسفل.**`)
      .addFields(
        { name: '🎭 الرتب والصلاحيات', value: rolesText.slice(0, 1024) },
        { name: '🗂️ الكاتيجوريات والرومات', value: catsText.slice(0, 1024) }
      )
      .setFooter({ text: `طلب بواسطة: ${message.author.username}` });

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

    await waitMsg.edit({ content: '', embeds: [embed], components: [row] });
  } catch (err) {
    console.error(err);
    await waitMsg.edit('❌ صار خطأ أثناء توليد الخطة. تأكد من مفتاح Gemini API والمحاولة مرة أخرى.');
  }
});

// التعامل مع أزرار الموافقة والإلغاء
client.on('interactionCreate', async (interaction) => {
  if (!interaction.isButton()) return;

  const isApprove = interaction.customId.startsWith('approve_');
  const isCancel = interaction.customId.startsWith('cancel_');
  if (!isApprove && !isCancel) return;

  const planId = interaction.customId.replace('approve_', '').replace('cancel_', '');
  const saved = pendingPlans.get(planId);

  if (!saved) {
    return interaction.reply({ content: '⚠️ هذه الخطة منتهية أو تم تنفيذها مسبقاً.', ephemeral: true });
  }

  // لا يسمح لغير صاحب الطلب بالضغط
  if (interaction.user.id !== saved.requesterId) {
    return interaction.reply({ content: '❌ فقط صاحب الطلب يمكنه الموافقة أو الإلغاء.', ephemeral: true });
  }

  if (isCancel) {
    pendingPlans.delete(planId);
    return interaction.update({ content: '🛑 تم إلغاء الخطة ولم يتم تغيير أي شيء في السيرفر.', embeds: [], components: [] });
  }

  // بدء التنفيذ بعد الموافقة
  pendingPlans.delete(planId);
  await interaction.update({ content: '🚀 تم أخذ الإذن! جاري إنشاء الرتب والرومات وضبط الصلاحيات...', embeds: [], components: [] });

  const guild = interaction.guild;
  const { plan } = saved;
  const roleMap = new Map();
  roleMap.set('@everyone', guild.roles.everyone.id);

  try {
    // 1) إنشاء الرتب أولاً
    for (const r of plan.roles) {
      const createdRole = await guild.roles.create({
        name: r.name,
        color: r.color || '#95a5a6',
        hoist: Boolean(r.hoist),
        permissions: resolvePermissions(r.permissions),
        reason: `طلب بناء سيرفر بواسطة ${interaction.user.tag}`,
      });
      roleMap.set(r.name, createdRole.id);
    }

    // 2) إنشاء الكاتيجوريات والرومات مع تطبيق الـ Overwrites
    let channelCount = 0;
    for (const cat of plan.categories) {
      const createdCat = await guild.channels.create({
        name: cat.name,
        type: ChannelType.GuildCategory,
      });

      for (const ch of cat.channels) {
        const permissionOverwrites = [];

        for (const ov of ch.overwrites || []) {
          const roleId = roleMap.get(ov.target);
          if (!roleId) continue;

          permissionOverwrites.push({
            id: roleId,
            allow: (ov.allow || []).map((p) => PermissionFlagsBits[p]).filter(Boolean),
            deny: (ov.deny || []).map((p) => PermissionFlagsBits[p]).filter(Boolean),
          });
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

    await interaction.followUp(
      `✅ **تم بناء السيرفر بنجاح!**\n• الرتب المنشأة: **${plan.roles.length}**\n• الكاتيجوريات: **${plan.categories.length}**\n• الرومات: **${channelCount}**`
    );
  } catch (err) {
    console.error(err);
    await interaction.followUp('❌ صار خطأ أثناء الإنشاء. تأكد إن البوت عنده صلاحية `Administrator` وإن رتبته أعلى من الرتب المطلوبة.');
  }
});

client.login(process.env.DISCORD_TOKEN);
