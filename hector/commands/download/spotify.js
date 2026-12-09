const { fetchSpotifyData } = require('../../../kango/media');
const yts = require('yt-search');

module.exports = [{
  command: ["spotify"],
  tags: ["media"],
  help: ["music [spotify track link]"],
  operate: async ({ m, reply, args, Kango }) => {
    const prefixes = [".", ","];
    const text = m?.message?.conversation || m?.message?.extendedTextMessage?.text || "";
    const usedPrefix = prefixes.find(p => text.startsWith(p)) || ".";
    const commandName = "spotify";

    const spotifyUrl = args.join(" ");
    if (!spotifyUrl || !spotifyUrl.includes("spotify.com/track")) {
      return reply(`*Example:* ${usedPrefix + commandName} https://open.spotify.com/track/3lWzVNe1yFZlkeBBzUuZYu`);
    }

    try {
      await Kango.sendMessage(m.chat, {
        react: { text: "🎵", key: m.key }
      });

      const axios = require("axios");
      const res = await fetchSpotifyData(spotifyUrl);

      if (res.data.status !== 200 || !res.data.result) {
        return reply("*Unable to fetch song. Make sure the Spotify link is valid.*");
      }

      const { title, artist, album_artist, cover_url, download, url } = res.data.result;

      await Kango.sendMessage(m.chat, {
        react: { text: "✅", key: m.key }
      });

      const caption =
        `🎶 *KANGO-XMD - SPOTIFY DOWNLOADER*\n` +
        `🎧 *Title:* ${title}\n` +
        `🧑‍🎤 *Artist:* ${artist}\n` +
        `💽 *Album Artist:* ${album_artist}\n` +
        `🔗 *Spotify URL:* ${url}\n` +
        `𝙋𝙤𝙬𝙚𝙧𝙚𝙙 𝘽𝙮 𝙃𝙚𝙘𝙩𝙤𝙧`;

      await Kango.sendMessage(m.chat, {
        image: { url: cover_url },
        caption
      }, { quoted: m });

      await Kango.sendMessage(m.chat, {
        audio: { url: download },
        mimetype: "audio/mp4",
        fileName: `${title || "song"}.mp3`,
        caption: `🎶 *Here's your Spotify track:* ${title || "your requested track"}\n🔊 *Enjoy you track!*`
      }, { quoted: m });

    } catch (error) {
      console.error("Spotify Music Error:", error);
      reply("*Failed to process your Spotify link. Please try again later or use a different one.*");
    }
  }
}];
