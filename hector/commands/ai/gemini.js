'use strict';

const { askKangoAI } = require('../../../kango/kango-ai-client');

module.exports = [{
  command: ["gemini"],
  operate: async ({ Kango, m, reply, text }) => {
    if (!text || !text.trim()) {
      return reply('*Please enter a question for Gemini.*');
    }

    try {
      if (Kango && m?.chat && m?.key) {
        await Kango.sendMessage(m.chat, { react: { text: '⏳', key: m.key } });
      }

      const answer = await askKangoAI('gemini-main', text);

      if (Kango && m?.chat && m?.key) {
        await Kango.sendMessage(m.chat, { react: { text: '✅', key: m.key } });
      }
      return reply(answer);
    } catch (error) {
      console.error('[gemini] Kango API error:', error.message);
      if (Kango && m?.chat && m?.key) {
        await Kango.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => {});
      }
      return reply('*Gemini is temporarily unavailable. Please try again shortly.*');
    }
  }
}];
