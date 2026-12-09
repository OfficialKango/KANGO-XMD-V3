const { fetchYouTubeMedia } = require('../../../kango/api-downloaders');

module.exports = [{
  command: ['ytmp4'],
  operate: async ({ Kango, m, reply, text }) => {
    const react = emoji => Kango.sendMessage(m.chat, { react: { text: emoji, key: m.key } });
    const match = String(text || '').match(/https?:\/\/[^\s]+/i);
    if (!match) return reply('*Please provide a valid YouTube video URL!*');
    await react('⚙️');
    try {
      const media = await fetchYouTubeMedia(match[0], 'video');
      await Kango.sendMessage(m.chat, {
        video: media.buffer, mimetype: media.mimetype || 'video/mp4',
        fileName: media.title + '.mp4', caption: media.title + (media.quality ? '\n' + media.quality : '')
      }, { quoted: m });
      await react('✅');
    } catch (error) {
      console.error('[YTMP4] KANGO API error:', error.message);
      await react('❌');
      await reply('❌ YouTube video download failed: ' + error.message);
    }
  }
}];
