const { fetchPinterestMedia } = require('../../../kango/api-downloaders');

module.exports = [{
  command: ['pinterest', 'pindl'],
  operate: async ({ Kango, m, reply, text }) => {
    const react = emoji => Kango.sendMessage(m.chat, { react: { text: emoji, key: m.key } });
    if (!text || !/https?:\/\//i.test(text)) return reply('*Please provide a public Pinterest video Pin URL!*');
    await react('⏳');
    try {
      const media = await fetchPinterestMedia(text.trim());
      await Kango.sendMessage(m.chat, {
        video: media.buffer, mimetype: 'video/mp4',
        fileName: media.title + '.mp4', caption: media.title
      }, { quoted: m });
      await react('✅');
    } catch (error) {
      console.error('[PINTEREST] KANGO API error:', error.message);
      await react('❌');
      await reply('❌ Pinterest download failed: ' + error.message);
    }
  }
}];
