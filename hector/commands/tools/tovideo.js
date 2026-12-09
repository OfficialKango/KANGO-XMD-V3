const fetch = require('node-fetch'); 
const fs = require("fs");
const axios = require('axios');
const { exec } = require('child_process');
const { getRandom } = require('../../../kango/myfunc');
const { toMp3, audioToVideo } = require("../../../kango/converter"); 
const path = require('path');
const { getDevice } = require('@whiskeysockets/baileys');

module.exports = [{
  command: ["tovideo"],
  tags: ["tools"],
  help: ["audiotovideo"],
  operate: async ({ Kango, m, quoted, reply }) => {
    let video;
    try {
      await Kango.sendMessage(m.chat, { react: { text: "⏳", key: m.key } });

      if (!quoted || !["audioMessage", "ptt"].includes(quoted.mtype)) {
        await Kango.sendMessage(m.chat, { react: { text: "❌", key: m.key } });
        return reply("*Reply to an audio message to convert it into video.*");
      }

      const { audioToVideo } = require("../../../kango/converter");
      const media = await quoted.download();

      if (!media || media.length === 0) {
        await Kango.sendMessage(m.chat, { react: { text: "❌", key: m.key } });
        return reply("*Failed to download audio. Please try again.*");
      }

      console.log(`[${m.sender}] Audio downloaded, size: ${media.length} bytes`);

      video = await audioToVideo(media, "mp3");

      if (!video?.data || video?.data?.length === 0) {
        console.error(`[${m.sender}] FFmpeg output is empty.`);
        await Kango.sendMessage(m.chat, { react: { text: "❌", key: m.key } });
        return reply("*Conversion failed. FFmpeg returned no data.*");
      }

      await Kango.sendMessage(m.chat, {
        video: video.data,
        mimetype: "video/mp4",
        caption: "✅ Audio converted to video successfully🚀.",
        quoted: m
      });

      await Kango.sendMessage(m.chat, { react: { text: "✅", key: m.key } });

    } catch (err) {
      console.error(`[${m.sender}] Error during .tovideo:`, err);
      await Kango.sendMessage(m.chat, { react: { text: "❌", key: m.key } });
      reply("*An error occurred during conversion. Check logs.*");
    } finally {
      await video?.delete?.();
    }
  }
}];
