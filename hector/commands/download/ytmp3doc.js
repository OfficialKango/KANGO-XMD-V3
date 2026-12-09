const { fetchYouTubeMedia } = require('../../../kango/media');
const yts = require('yt-search');

module.exports = [{
  command: ['ytmp3doc'],
  operate: async ({ Kango, m, reply, text }) => {
    if (!text) return reply('*Please provide a valid YouTube link!*');

    try {
      const urlMatch = text.match(/(?:https?:\/\/)?(?:youtu\.be\/|(?:www\.|m\.)?youtube\.com\/(?:watch\?v=|v\/|embed\/|shorts\/|playlist\?list=)?)([a-zA-Z0-9_-]{11})/gi);
      if (!urlMatch) return reply('*Seems like your message does not contain a valid YouTube link*');

      const link = urlMatch[0];
      const downloaded = await fetchYouTubeMedia(link, 'audio');

      await Kango.sendMessage(m.chat, {
        document: downloaded.buffer,
        mimetype: 'audio/mpeg',
        fileName: `${link}.mp3`
      }, { quoted: m });

    } catch (error) {
      console.error('ytmp3doc command failed:', error);
      reply(`Error: ${error.message}`);
    }
  }
}];
