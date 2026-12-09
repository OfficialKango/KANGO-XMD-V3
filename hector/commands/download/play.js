const { fetchYouTubePlay } = require('../../../kango/youtube-api');

module.exports = [{
  command: ['play'],
  operate: async ({ Kango, m, reply, text }) => {
    const react = async emoji => Kango.sendMessage(m.chat, {
      react: { text: emoji, key: m.key }
    });

    await react('🎵');

    if (!text || !text.trim()) {
      await react('❌');
      return reply('❌ *Please provide a song name!*\n\n*Example:* `.play Lilly Alan Walker`');
    }

    try {
      const track = await fetchYouTubePlay(text);

      if (track.thumbnail) {
        await Kango.sendMessage(m.chat, {
          image: { url: track.thumbnail },
          caption: `🎵 *${track.title}*\n\n⏳ Getting your audio ready...\n\n> *Powered by KANGO API*`
        }, { quoted: m });
      } else {
        await reply(`🎵 *${track.title}*\n\n⏳ Getting your audio ready...`);
      }

      const safeTitle = String(track.title || text).replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').trim().slice(0, 120) || 'KANGO-YouTube-Audio';
      await Kango.sendMessage(m.chat, {
        audio: track.buffer,
        mimetype: track.mimetype || 'audio/mpeg',
        fileName: `${safeTitle}.mp3`
      }, { quoted: m });

      await react('✅');
    } catch (error) {
      console.error('[PLAY] KANGO YouTube API failed:', error.message);
      await react('❌');
      return reply(`❌ *YouTube Play failed.*\n${error.message}\n\nPlease try again later.`);
    }
  }
}];
