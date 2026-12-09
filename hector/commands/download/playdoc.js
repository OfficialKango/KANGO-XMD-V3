const { fetchYouTubeMedia } = require('../../../kango/media');
const yts = require('yt-search');

module.exports = [{
  command: ['playdoc', 'songdoc'],
  operate: async ({ Kango, m, reply, text }) => {
    if (!text) return reply('*Please provide a song name!*');

    try {
      const search = await yts(text);
      if (!search || search.all.length === 0) return reply('*The song you are looking for was not found.*');

      const video = search.all[0];
      const downloaded = await fetchYouTubeMedia(video.url, 'audio');

      await Kango.sendMessage(m.chat, {
        document: downloaded.buffer,
        mimetype: 'audio/mpeg',
        fileName: `${video.title}.mp3`
      }, { quoted: m });

    } catch (error) {
      console.error('playdoc command failed:', error);
      reply(`Error: ${error.message}`);
    }
  }
}];
