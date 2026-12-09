'use strict';

const { askKangoAI } = require('../../../kango/kango-ai-client');

module.exports = [{
  command: ["llama"],
  operate: async ({ Kango, m, reply, text }) => {
    if (!text || !text.trim()) {
      return reply('*Please enter a question for Llama.*');
    }

    try {
      if (Kango && m?.chat && m?.key) {
        await Kango.sendMessage(m.chat, { react: { text: '⏳', key: m.key } });
      }

      const answer = await askKangoAI('claude-medium', text);

      if (Kango && m?.chat && m?.key) {
        await Kango.sendMessage(m.chat, { react: { text: '✅', key: m.key } });
      }
      return reply(answer);
    } catch (error) {
      console.error('[llama] Kango API error:', error.message);
      if (Kango && m?.chat && m?.key) {
        await Kango.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => {});
      }
      return reply('*Llama is temporarily unavailable. Please try again shortly.*');
    }
  }
}];
