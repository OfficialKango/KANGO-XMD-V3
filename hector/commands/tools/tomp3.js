const fs = require('fs');
const { exec } = require('child_process');
const { getRandom } = require('../../../kango/myfunc');

module.exports = [{
  command: ["tomp3"],
  tags: ["tools"],
  help: ["videotomp3 "],
  operate: async ({ Kango, m, quoted, reply }) => {
    await Kango.sendMessage(m.chat, {
      react: { text: "⏳", key: m.key }
    });
    if (!quoted || quoted.mtype !== "videoMessage") {
      await Kango.sendMessage(m.chat, {
        react: { text: "❌", key: m.key }
      });
      return reply("*Please reply to a video to convert it to MP3!*");
    }

    let audio;
    try {
      const { toMp3 } = require("../../../kango/converter");
      const media = await quoted.download();
      audio = await toMp3(media, "mp4");

      await Kango.sendMessage(m.chat, {
        audio: audio.data,
        mimetype: "audio/mpeg",
        ptt: false,
        quoted: m
      });
      await Kango.sendMessage(m.chat, {
        react: { text: "✅", key: m.key }
      });
    } catch (e) {
      console.error("tomp3 command failed:", e);
      await Kango.sendMessage(m.chat, {
        react: { text: "❌", key: m.key }
      }).catch(() => {});
      await reply("*Failed to convert video to MP3.*").catch(() => {});
    } finally {
      // Always remove conversion files, even if WhatsApp fails to send the audio.
      await audio?.delete?.();
    }
  }
}];