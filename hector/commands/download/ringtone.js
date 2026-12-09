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
  command: ['ringtone'],
  operate: async ({ m, text, prefix, command, Kango, reply }) => {
    if (!text) return reply(`*Example: ${prefix + command} black rover*`);
    
    try {
      let anutone2 = await fetchRingtoneData(text);
      let result = anutone2[Math.floor(Math.random() * anutone2.length)];
      
      await Kango.sendMessage(
        m.chat,
        {
          audio: { url: result.audio },
          fileName: result.title + ".mp3",
          mimetype: "audio/mpeg",
        },
        { quoted: m }
      );
    } catch (error) {
      reply(`Error fetching ringtone: ${error.message}`);
    }
  }
}];
