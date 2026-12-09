const { fetchTikTokMedia } = require('../../../kango/api-downloaders');

module.exports = [{
  command: ["tiktok", "tikdl", "tiktokvideo"],
  operate: async ({ Kango, m, reply, args }) => {
    const react = emoji => Kango.sendMessage(m.chat, { react: { text: emoji, key: m.key } });
    const url = args?.[0];
    if (!url) return reply('*Please provide a TikTok video URL!*');
    await react('📥');
    try {
      const media = await fetchTikTokMedia(url, 'video');
      await Kango.sendMessage(m.chat, {
        video: media.buffer, mimetype: media.mimetype || 'video/mp4',
        fileName: media.title + '.mp4', caption: media.title
      }, { quoted: m });
      await react('✅');
    } catch (error) {
      console.error('[TIKTOK] KANGO API error:', error.message);
      await react('❌');
      await reply('❌ TikTok download failed: ' + error.message);
    }
  }
}];
