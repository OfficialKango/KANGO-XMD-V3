const myTikTokVideos = require('../../../media/tiktokquote.js');
const { fetchTikTokMedia } = require('../../../kango/api-downloaders');

module.exports = [{
  command: ["tikquote", "tikquotes"],
  operate: async ({ m, Kango, reply }) => {
    await Kango.sendMessage(m.chat, {
      react: { text: "⚙️", key: m.key }
    });

    try {
      const randomUrl = myTikTokVideos[Math.floor(Math.random() * myTikTokVideos.length)];
      const res = await fetchTikTokMedia(randomUrl, 'video');

      if (!res?.buffer) {
        await Kango.sendMessage(m.chat, {
          react: { text: "❌", key: m.key }
        });
        return reply("Failed to fetch video.");
      }

      await Kango.sendMessage(m.chat, {
        caption: global.wm,
        video: res.buffer,
        fileName: "tikquote_video.mp4",
        mimetype: "video/mp4"
      }, { quoted: m });

      await Kango.sendMessage(m.chat, {
        react: { text: "✅", key: m.key }
      });
    } catch (err) {
      await Kango.sendMessage(m.chat, {
        react: { text: "❌", key: m.key }
      });
      reply("Error fetching video: " + err.message);
    }
  }
}];
