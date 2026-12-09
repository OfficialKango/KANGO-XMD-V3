const {
  fetchApkSearch, fetchApkDetails, fetchGoogleDriveData, fetchPinterestData,
  fetchImageGenerationUrl, fetchItunesData, fetchMediafireData,
  fetchXnxxSearch, fetchXnxxVideo, fetchRingtoneData,
} = require('../../../kango/media');
const fetch = require('node-fetch');
const fs = require('fs');
const path = require('path');
const axios = require('axios');
const FormData = require('form-data');
const { Buffer } = require('buffer');

module.exports = [{
  command: ["img"],
  tags: ["ai", "tools"],
  help: ["img <number> <prompt>"],
  operate: async ({ Kango, m, text, args, reply }) => {
    try {
      if (!text) return reply(`*Example:* .img 3 anime cat girl`);

      // Parse number of images and prompt
      const count = parseInt(args[0]);
      const numImages = isNaN(count) ? 5 : Math.min(count, 12); // Max 12 images
      const prompt = isNaN(count) ? text : args.slice(1).join(" ");

      if (!prompt) return reply(`*Please provide a prompt to generate images.*\n*Example:* .img 2 sunset over mountains`);

      await Kango.sendMessage(m.chat, { react: { text: "🎨", key: m.key } });

      const apiUrl = fetchImageGenerationUrl(prompt);
      const footer = "\n> *𝙋𝙤𝙬𝙚𝙧𝙚𝙙 𝘽𝙮 𝙃𝙚𝙘𝙩𝙤𝙧©*";

      for (let i = 0; i < numImages; i++) {
        await Kango.sendMessage(m.chat, {
          image: { url: apiUrl },
          caption: `${footer}`
        }, { quoted: m });
      }

      await Kango.sendMessage(m.chat, { react: { text: "✅", key: m.key } });

    } catch (err) {
      console.error("Image generation error:", err);
      await Kango.sendMessage(m.chat, { react: { text: "❌", key: m.key } });
      reply("*An error occurred while generating images. Try again later.*");
    }
  }
}];
