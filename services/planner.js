const { GoogleGenAI, Type } = require('@google/genai');

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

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
                      target: { type: Type.STRING },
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

function validatePlan(data) {
  if (!data || typeof data !== 'object') return 'ملف JSON غير صالح.';
  if (!Array.isArray(data.roles) || !Array.isArray(data.categories)) {
    return 'يجب أن يحتوي الملف على مصفوفتي roles و categories.';
  }
  for (const cat of data.categories) {
    if (!cat?.name || !Array.isArray(cat.channels)) {
      return 'كل كاتيجوري يجب أن يحتوي على name و channels.';
    }
  }
  return null;
}

async function generatePlanFromRequest(userRequest, attachment) {
  const contents = [
    `صمّم خطة سيرفر ديسكورد بالعربي بناءً على الطلب التالي:\n"${userRequest}"\n` +
      'استخدم أسماء صلاحيات discord.js الرسمية بالإنجليزية في permissions و allow و deny، ' +
      'وحدد الـ overwrites بدقة لمن يرى الروم ويكتب أو يتكلم.',
  ];

  if (attachment && attachment.contentType?.startsWith('image/')) {
    const res = await fetch(attachment.url);
    const buffer = Buffer.from(await res.arrayBuffer());
    contents.push({
      inlineData: {
        mimeType: attachment.contentType,
        data: buffer.toString('base64'),
      },
    });
  }

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents,
    config: {
      responseMimeType: 'application/json',
      responseSchema: serverPlanSchema,
    },
  });

  const plan = JSON.parse(response.text);
  const error = validatePlan(plan);
  if (error) throw new Error(error);
  return plan;
}

module.exports = { generatePlanFromRequest, validatePlan };
