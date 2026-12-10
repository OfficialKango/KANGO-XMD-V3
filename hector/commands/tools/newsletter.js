const fetch = require('node-fetch'); 
const axios = require('axios');
const { resolveNewsletterInvite } = require('../../../lib/newsletterRaw');

module.exports = [{
  command: ["newsletter"],
  alias: ["cjid", "id", "channelinfo", "chaninfo"],
  tags: ["whatsapp"],
  help: ["newsletter <channel-link>"],
  operate: async ({ Kango, m, text, reply, sender }) => {
    try {
      if (!text) {
        return await reply(`📡 *WhatsApp Channel Info*\n\nUsage: .newsletter <channel-link>\nExample: .newsletter https://whatsapp.com/channel/0029Vb5yGMgBKfi6JAAYiZ1U`);
      }

      const match = text.match(/whatsapp\.com\/channel\/([\w-]+)/);
      if (!match) return await reply('❌ Invalid WhatsApp channel link!');

      const inviteId = match[1];
      
      let channelId = null;
      let externalInfo = null;

      // METHOD 1: Resolve the invite with a raw WMex query.
      // This avoids Baileys JSON.parse() on WhatsApp's Argo-encoded response.
      try {
        channelId = await resolveNewsletterInvite(Kango, inviteId);
      } catch (error) {
        console.log('[NEWSLETTER] Direct raw invite resolution failed:', error.message);
      }

      // METHOD 2: Get detailed info from external API
      try {
        const { data } = await axios.get(`https://api.nexoracle.com/stalking/whatsapp-channel?apikey=e276311658d835109c&url=${encodeURIComponent(text)}`, {
          timeout: 15000
        });
        if (data?.result) {
          externalInfo = data.result;
        }
      } catch (error) {
        console.log('❌ External API failed for details');
      }

      // Combine information
      const infoText = (id, info) => {
        const title = info?.title || 'No name';
        const followers = info?.followers || 'Not available';
        const description = info?.description || 'No description';
        const nJid = id || info?.newsletterJid || 'Not available';
        
        return `📡 *WhatsApp Channel Information*\n\n` +
               `🔖 *Channel ID:* ${nJid}\n` +
               `📛 *Name:* ${title}\n` +
               `👥 *Followers:* ${followers}\n` +
               `📝 *Description:* ${description}\n` +
               `🔗 *Invite ID:* ${inviteId}\n\n` +
               `👤 *Requested by:* @${sender.split('@')[0]}\n` +
               `> © Powered by KANGO-XMD`;
      };

      if (channelId || externalInfo) {
        const resultText = infoText(channelId, externalInfo);
        if (externalInfo?.image) {
          await Kango.sendMessage(m.chat, {
            image: { url: externalInfo.image },
            caption: resultText,
            mentions: [sender]
          }, { quoted: m });
        } else {
          await reply(resultText);
        }
      } else {
        await reply('❌ Failed to fetch channel information. The channel may be private or the link is invalid.');
      }

    } catch (error) {
      console.error('Newsletter command error:', error);
      await reply('❌ An unexpected error occurred while fetching channel information.');
    }
  }
}];
