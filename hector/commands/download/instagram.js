const { fetchInstagramMedia } = require('../../../kango/api-downloaders');

module.exports = [{
  command: ["instagram", "insta"],
  operate: async ({ Kango, m, reply, text }) => {
    const react = emoji => Kango.sendMessage(m.chat, { react: { text: emoji, key: m.key } });
    if (!text || !/https?:\/\//i.test(text)) return reply('*Please provide a public Instagram post or Reel URL!*');
    await react('⏳');
    try {
      const result = await fetchInstagramMedia(text.trim());
      for (const item of result.items) {
        if (item.type === 'image') {
          await Kango.sendMessage(m.chat, { image: item.buffer, mimetype: item.mimetype || 'image/jpeg', caption: result.title }, { quoted: m });
        } else {
          await Kango.sendMessage(m.chat, { video: item.buffer, mimetype: item.mimetype || 'video/mp4', fileName: result.title + '.mp4' }, { quoted: m });
        }
      }
      await react('✅');
    } catch (error) {
      console.error('[INSTAGRAM] KANGO API error:', error.message);
      await react('❌');
      await reply('❌ Instagram download failed: ' + error.message);
    }
  }
}];
