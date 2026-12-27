const PRESETS = {
  community: {
    summary: 'قالب مجتمع وألعاب مع رتب إدارة ومشرفين وأعضاء، ورومات للقراءة فقط وصوتية.',
    roles: [
      { name: 'إدارة', color: '#e74c3c', hoist: true, permissions: ['Administrator'] },
      { name: 'مشرف', color: '#3498db', hoist: true, permissions: ['ManageMessages', 'KickMembers'] },
      { name: 'عضو', color: '#2ecc71', hoist: false, permissions: ['ViewChannel', 'SendMessages'] },
    ],
    categories: [
      {
        name: '📌 معلومات',
        channels: [
          {
            name: 'القوانين',
            type: 'text',
            overwrites: [
              { target: '@everyone', allow: ['ViewChannel'], deny: ['SendMessages'] },
              { target: 'إدارة', allow: ['SendMessages'] },
            ],
          },
          {
            name: 'الإعلانات',
            type: 'text',
            overwrites: [
              { target: '@everyone', allow: ['ViewChannel'], deny: ['SendMessages'] },
              { target: 'إدارة', allow: ['SendMessages'] },
            ],
          },
        ],
      },
      {
        name: '💬 الدردشة',
        channels: [
          { name: 'عام', type: 'text', overwrites: [] },
          { name: 'أوامر-البوت', type: 'text', overwrites: [] },
        ],
      },
      {
        name: '🔊 الصوتيات',
        channels: [
          { name: 'تجمع-1', type: 'voice', overwrites: [] },
          { name: 'تجمع-2', type: 'voice', overwrites: [] },
        ],
      },
    ],
  },

  store: {
    summary: 'قالب متجر واشتراكات مع فروع طلبات، آراء العملاء، وتذاكر دعم خاصة.',
    roles: [
      { name: 'المالك', color: '#9b59b6', hoist: true, permissions: ['Administrator'] },
      { name: 'فريق-الطلبات', color: '#f1c40f', hoist: true, permissions: ['ManageChannels', 'ManageMessages'] },
      { name: 'عميل', color: '#1abc9c', hoist: false, permissions: ['ViewChannel', 'SendMessages'] },
    ],
    categories: [
      {
        name: '🛒 المتجر',
        channels: [
          {
            name: 'الأسعار-والخدمات',
            type: 'text',
            overwrites: [
              { target: '@everyone', allow: ['ViewChannel'], deny: ['SendMessages'] },
              { target: 'المالك', allow: ['SendMessages'] },
            ],
          },
          { name: 'آراء-العملاء', type: 'text', overwrites: [] },
        ],
      },
      {
        name: '🎫 الدعم',
        channels: [
          {
            name: 'فتح-تذكرة',
            type: 'text',
            overwrites: [{ target: '@everyone', allow: ['ViewChannel'], deny: ['SendMessages'] }],
          },
        ],
      },
    ],
  },

  design: {
    summary: 'قالب تصميم وأفاتارات مع رومات عرض الأعمال، طلبات، وحالة البوتات.',
    roles: [
      { name: 'مصمم', color: '#e84393', hoist: true, permissions: ['ManageMessages'] },
      { name: 'VIP', color: '#a29bfe', hoist: true, permissions: ['ViewChannel', 'SendMessages'] },
    ],
    categories: [
      {
        name: '🎨 الاستوديو',
        channels: [
          {
            name: 'معرض-الأعمال',
            type: 'text',
            overwrites: [
              { target: '@everyone', allow: ['ViewChannel'], deny: ['SendMessages'] },
              { target: 'مصمم', allow: ['SendMessages'] },
            ],
          },
          { name: 'طلبات-التصميم', type: 'text', overwrites: [] },
        ],
      },
    ],
  },
};

module.exports = { PRESETS };
