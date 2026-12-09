const { fetchTikTokMedia } = require('../../../kango/api-downloaders');

module.exports = [{
  command: ['tiktokaudio'],
  operate: async ({ Kango, m, reply, args }) => {
    const react = emoji => Kango.sendMessage(m.chat, { react: { text: emoji, key: m.key } });
    const url = args?.[0];
    if (!url) return reply('*Please provide a TikTok video URL!*');
    await react('⏳');
    try {
      const media = await fetchTikTokMedia(url, 'audio');
      await Kango.sendMessage(m.chat, {
        audio: media.buffer, mimetype: media.mimetype || 'audio/mpeg',
        fileName: media.title + '.mp3'
      }, { quoted: m });
      await react('✅');
    } catch (error) {
      console.error('[TIKTOK AUDIO] KANGO API error:', error.message);
      await react('❌');
      await reply('❌ TikTok audio download failed: ' + error.message);
    }
  }
}];
