'use strict';

const { askKangoAI } = require('../../../kango/kango-ai-client');

module.exports = [{
  command: ["gpt", "gpt45", "gpt-4.5"],
  operate: async ({ Kango, m, reply, text }) => {
    if (!text || !text.trim()) {
      return reply('*Please enter a question for GPT.*');
    }

    try {
      if (Kango && m?.chat && m?.key) {
        await Kango.sendMessage(m.chat, { react: { text: '⏳', key: m.key } });
      }

      const answer = await askKangoAI('gpt-medium', text);

      if (Kango && m?.chat && m?.key) {
        await Kango.sendMessage(m.chat, { react: { text: '✅', key: m.key } });
      }
      return reply(answer);
    } catch (error) {
      console.error('[gpt] Kango API error:', error.message);
      if (Kango && m?.chat && m?.key) {
        await Kango.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => {});
      }
      return reply('*GPT is temporarily unavailable. Please try again shortly.*');
    }
  }
}];
