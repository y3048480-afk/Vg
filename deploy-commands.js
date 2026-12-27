require('dotenv').config();
const { REST, Routes, SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

const commands = [
  new SlashCommandBuilder()
    .setName('بانال')
    .setDescription('إرسال لوحة فتح الغرف الخاصة لبناء السيرفرات')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  new SlashCommandBuilder()
    .setName('بناء')
    .setDescription('توليد خطة سيرفر بالذكاء الاصطناعي (اختياري: إرفاق مخطط)')
    .addStringOption((opt) =>
      opt.setName('الوصف').setDescription('اشرح السيرفر والرتب والصلاحيات').setRequired(true)
    )
    .addAttachmentOption((opt) =>
      opt.setName('مخطط').setDescription('صورة لمخطط شجرة الرومات أو الرتب').setRequired(false)
    ),

  new SlashCommandBuilder()
    .setName('قالب')
    .setDescription('تحميل قالب جاهز للموافقة')
    .addStringOption((opt) =>
      opt
        .setName('النوع')
        .setDescription('اختر القالب')
        .setRequired(true)
        .addChoices(
          { name: 'مجتمع وألعاب', value: 'community' },
          { name: 'متجر واشتراكات', value: 'store' },
          { name: 'تصميم وأفاتارات', value: 'design' }
        )
    ),

  new SlashCommandBuilder()
    .setName('تصدير')
    .setDescription('تصدير آخر خطة معتمدة كملف JSON'),

  new SlashCommandBuilder()
    .setName('استيراد')
    .setDescription('استيراد خطة من ملف JSON للموافقة')
    .addAttachmentOption((opt) =>
      opt.setName('ملف').setDescription('ملف plan.json').setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName('اغلاق')
    .setDescription('إغلاق غرفتك الخاصة الحالية'),
].map((c) => c.toJSON());

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

(async () => {
  await rest.put(
    Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
    { body: commands }
  );
  console.log('✅ تم تسجيل أوامر السلاش بنجاح.');
})();
