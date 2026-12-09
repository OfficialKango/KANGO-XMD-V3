'use strict';

const { askKangoAI } = require('../../../kango/kango-ai-client');

module.exports = [{
  command: ["perplexity"],
  operate: async ({ Kango, m, reply, text }) => {
    if (!text || !text.trim()) {
      return reply('*Please enter a question for Perplexity.*');
    }

    try {
      if (Kango && m?.chat && m?.key) {
        await Kango.sendMessage(m.chat, { react: { text: '⏳', key: m.key } });
      }

      const answer = await askKangoAI('grok-main', text);

      if (Kango && m?.chat && m?.key) {
        await Kango.sendMessage(m.chat, { react: { text: '✅', key: m.key } });
      }
      return reply(answer);
    } catch (error) {
      console.error('[perplexity] Kango API error:', error.message);
      if (Kango && m?.chat && m?.key) {
        await Kango.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => {});
      }
      return reply('*Perplexity is temporarily unavailable. Please try again shortly.*');
    }
  }
}];
