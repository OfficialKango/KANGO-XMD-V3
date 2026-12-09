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
  command: ['apk', 'apkdl'],
  operate: async ({ m, text, Kango, botname, reply }) => {
    if (!text) return reply("*Which apk do you want to download?*");
    
    try {
      let kyuu = await fetchApkSearch(text);
      let hector = await fetchApkDetails(kyuu.BK9[0].id);

      await Kango.sendMessage(
        m.chat,
        {
          document: { url: hector.BK9.dllink },
          fileName: hector.BK9.name,
          mimetype: "application/vnd.android.package-archive",
          contextInfo: {
            externalAdReply: {
              title: botname,
              body: `${hector.BK9.name}`,
              thumbnailUrl: `${hector.BK9.icon}`,
              sourceUrl: `${hector.BK9.dllink}`,
              mediaType: 2,
              showAdAttribution: true,
              renderLargerThumbnail: false
            }
          }
        },
        { quoted: m }
      );
    } catch (error) {
      reply(`*Error fetching APK details*\n${error.message}`);
    }
  }
 }];
