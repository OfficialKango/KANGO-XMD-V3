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
  command: ['xvideos', 'porn', 'xdl'],
  operate: async ({ m, text, isCreator, reply, mess, Kango, fetchJson }) => {
    await Kango.sendMessage(m.chat, {
      react: { text: "⏳", key: m.key }
    });

    if (!isCreator) {
      await Kango.sendMessage(m.chat, {
        react: { text: "❌", key: m.key }
      });
      return reply(mess.owner);
    }

    if (!text) {
      await Kango.sendMessage(m.chat, {
        react: { text: "❌", key: m.key }
      });
      return reply('*Please provide an xvideo search query!*');
    }

    try {
      const kutu = await fetchXnxxSearch(text);
      const vid1 = await fetchXnxxVideo(kutu.result.result[0].link);

      await Kango.sendMessage(m.chat, {
        video: { url: vid1.data.files.high },
        caption: global.wm,
        contextInfo: {
          externalAdReply: {
            title: global.botname,
            body: kutu.result.result[0].title,
            sourceUrl: kutu.result.result[0].link,
            mediaType: 2,
            mediaUrl: kutu.result.result[0].link,
          }
        }
      }, { quoted: m });

      const vid2 = await fetchXnxxVideo(kutu.result.result[1].link);

      await Kango.sendMessage(m.chat, {
        video: { url: vid2.data.files.high },
        caption: global.wm,
        contextInfo: {
          externalAdReply: {
            title: global.botname,
            body: kutu.result.result[1].title,
            sourceUrl: kutu.result.result[1].link,
            mediaType: 2,
            mediaUrl: kutu.result.result[1].link,
          }
        }
      }, { quoted: m });

      await Kango.sendMessage(m.chat, {
        react: { text: "✅", key: m.key }
      });

    } catch (error) {
      await Kango.sendMessage(m.chat, {
        react: { text: "❌", key: m.key }
      });
      reply("Error: " + error.message);
    }
  }
}];
