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
  command: ["removebg", "rmbg"],
  tags: ["tools"],
  help: ["removebg"],
  operate: async ({ Kango, m, reply }) => {
    try {
      const q = m.quoted ? m.quoted : m;
      const mime = (q.msg || q).mimetype || '';

      if (!mime.startsWith("image/") || !/\/(jpe?g|png)/.test(mime)) {
        return reply("❌ Please reply to a valid image (jpg, webp, jpeg, png).");
      }

      await Kango.sendMessage(m.chat, {
        react: { text: "⏳", key: m.key }
      });

      const img = await Kango.downloadMediaMessage(q);
      const formData = new FormData();
      formData.append("size", "auto");
      formData.append("image_file", img, "image.jpg");

      const response = await axios.post("https://api.remove.bg/v1.0/removebg", formData, {
        headers: {
          ...formData.getHeaders(),
          "X-Api-Key": "Zp1HW5vtCXNDZe6XLBheY4xP", // Your API key
        },
        responseType: "arraybuffer",
      });

      const buffer = Buffer.from(response.data, "binary");
      await Kango.sendMessage(m.chat, {
        image: buffer,
        caption: "✅ *Background removed successfully!🚀*",
      }, { quoted: m });

      await Kango.sendMessage(m.chat, {
        react: { text: "✅", key: m.key }
      });

    } catch (err) {
      console.error(err);
      await Kango.sendMessage(m.chat, {
        react: { text: "❌", key: m.key }
      });
      reply("❌ Failed to remove background. Make sure your image is valid and try again.");
    }
  }
}];
