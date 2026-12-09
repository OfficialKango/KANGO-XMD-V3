'use strict';

const { askKangoAI } = require('../../../kango/kango-ai-client');

module.exports = [{
  command: ["mini", "gpt4omini"],
  operate: async ({ Kango, m, reply, text }) => {
    if (!text || !text.trim()) {
      return reply('*Please enter a question for GPT Mini.*');
    }

    try {
      if (Kango && m?.chat && m?.key) {
        await Kango.sendMessage(m.chat, { react: { text: '⏳', key: m.key } });
      }

      const answer = await askKangoAI('gpt-mini', text);

      if (Kango && m?.chat && m?.key) {
        await Kango.sendMessage(m.chat, { react: { text: '✅', key: m.key } });
      }
      return reply(answer);
    } catch (error) {
      console.error('[mini] Kango API error:', error.message);
      if (Kango && m?.chat && m?.key) {
        await Kango.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => {});
      }
      return reply('*GPT Mini is temporarily unavailable. Please try again shortly.*');
    }
  }
}];
