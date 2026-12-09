const { fetchYouTubeMedia } = require('../../../kango/api-downloaders');

module.exports = [{
  command: ['ytmp3'],
  operate: async ({ Kango, m, reply, text }) => {
    const react = emoji => Kango.sendMessage(m.chat, { react: { text: emoji, key: m.key } });
    const match = String(text || '').match(/https?:\/\/[^\s]+/i);
    if (!match) return reply('*Please provide a valid YouTube video URL!*');
    await react('⚙️');
    try {
      const media = await fetchYouTubeMedia(match[0], 'audio');
      await Kango.sendMessage(m.chat, {
        audio: media.buffer, mimetype: media.mimetype || 'audio/mpeg',
        fileName: media.title + '.mp3'
      }, { quoted: m });
      await react('✅');
    } catch (error) {
      console.error('[YTMP3] KANGO API error:', error.message);
      await react('❌');
      await reply('❌ YouTube audio download failed: ' + error.message);
    }
  }
}];
