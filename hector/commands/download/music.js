const { fetchYouTubeMedia } = require('../../../kango/media');
const yts = require('yt-search');

module.exports = [{
  command: ["music"],
  tags: ["media"],
  help: ["music [song name]"],
  operate: async ({ m, reply, args, Kango }) => {
    const prefixes = [".", ","];
    const text = m?.message?.conversation || m?.message?.extendedTextMessage?.text || "";
    const usedPrefix = prefixes.find(p => text.startsWith(p)) || ".";
    const songName = args.join(" ");
    if (!songName) return reply(`*Example*: ${usedPrefix}music Time no dey - Shatta Wale`);

    try {
      await Kango.sendMessage(m.chat, { react: { text: "🎵", key: m.key } });
      const search = await yts(songName);
      const video = search.videos?.[0];
      if (!video) return reply(`*No results found for:* ${songName}`);

      await Kango.sendMessage(m.chat, {
        react: { text: "👍", key: m.key }
      });
      await Kango.sendMessage(m.chat, {
        image: { url: video.thumbnail },
        caption: `🎶 *KANGO-XMD - PLAYER*\\n🤖 *Title:* ${video.title}\\n👀 *Views:* ${video.views}\\n⏳ *Duration:* ${video.timestamp}\\n⏰ *Uploaded:* ${video.ago}\\n🔗 *Url:* ${video.url}\\n🥇 *𝙋𝙤𝙬𝙚𝙧𝙚𝙙 𝘽𝙮 𝙃𝙚𝙘𝙩𝙤𝙧*`
      }, { quoted: m });

      const downloaded = await fetchYouTubeMedia(video.url, "audio");
      await Kango.sendMessage(m.chat, {
        audio: downloaded.buffer,
        mimetype: downloaded.mimetype,
        fileName: `${downloaded.title || video.title}.mp3`,
        caption: `🎶 *Here's your song:* ${downloaded.title || video.title}\\n🔊 *Enjoy the vibes!*`
      }, { quoted: m });

      setTimeout(async () => {
        await Kango.sendMessage(m.chat, { react: { text: "💃", key: m.key } });
        await Kango.sendMessage(m.chat, { react: { text: "🎉", key: m.key } });
        await Kango.sendMessage(m.chat, { text: "🚀 *Boom!* Your music just dropped. Time to blast it loud!" });
      }, 5000);
    } catch (error) {
      console.error("Error during music command:", error);
      await Kango.sendMessage(m.chat, { react: { text: "❌", key: m.key } });
      reply("*An error occurred while processing your song. Try again later.*");
    }
  }
}];
