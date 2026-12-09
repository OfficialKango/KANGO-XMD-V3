const fetch = require('node-fetch'); 
const fs = require("fs");
const axios = require('axios');
const { exec } = require('child_process');
const { getRandom } = require('../../../kango/myfunc');
const { toMp3, audioToVideo } = require("../../../kango/converter"); 
const path = require('path');
const { getDevice } = require('@whiskeysockets/baileys');

module.exports = [{
  command: ["find"],
  operate: async ({ m, reply, Kango }) => {
    const crypto = require('crypto');
    const FormData = require('form-data');
    const { audioCut } = require('../../../kango/audio');

    const acrOptions = {
      host: 'identify-eu-west-1.acrcloud.com',
      endpoint: '/v1/identify',
      signature_version: '1',
      data_type: 'audio',
      secure: true,
      access_key: 'c816ad50a2bd6282e07b90447d93c38c',
      access_secret: 'ZpYSwmCFpRovcSQBCFCe1KArX7xt8DTkYx2XKiIP',
    };

    function buildStringToSign(method, uri, accessKey, dataType, signatureVersion, timestamp) {
      return [method, uri, accessKey, dataType, signatureVersion, timestamp].join('\n');
    }

    function sign(signString, accessSecret) {
      return crypto
        .createHmac('sha1', accessSecret)
        .update(Buffer.from(signString, 'utf-8'))
        .digest()
        .toString('base64');
    }

    const quoted = m.quoted || m.msg?.quoted;
    const mimetype = quoted?.mimetype || quoted?.msg?.mimetype;

    if (!quoted || !(mimetype && (mimetype.includes("audio") || mimetype.includes("video")))) {
      return reply("*Reply to an audio or video message!*");
    }

    try {
      const filePath = await Kango.downloadAndSaveMediaMessage(quoted, 'find');
      const data = await audioCut(filePath, 0, 15); // cut first 15 seconds
      const timestamp = Math.floor(Date.now() / 1000);

      const stringToSign = buildStringToSign(
        'POST',
        acrOptions.endpoint,
        acrOptions.access_key,
        acrOptions.data_type,
        acrOptions.signature_version,
        timestamp
      );

      const signature = sign(stringToSign, acrOptions.access_secret);

      const form = new FormData();
      form.append('sample', data, { filename: 'sample.mp3' });
      form.append('sample_bytes', data.length);
      form.append('access_key', acrOptions.access_key);
      form.append('data_type', acrOptions.data_type);
      form.append('signature_version', acrOptions.signature_version);
      form.append('signature', signature);
      form.append('timestamp', timestamp);

      const response = await fetch(`https://${acrOptions.host}${acrOptions.endpoint}`, {
        method: 'POST',
        body: form,
        headers: form.getHeaders(),
      });

      const result = await response.json();

      if (result.status.msg !== 'Success') {
        return reply(`❌ Failed: ${result.status.msg}`);
      }

      const song = result.metadata.music[0];
      const { title, album, release_date, artists } = song;

      const output = `*Title:* ${title}
*Album:* ${album?.name || "-"}
*Artists:* ${artists?.map(a => a.name).join(', ') || "-"}
*Release Date:* ${release_date || "-"}`;

      await Kango.sendMessage(m.chat, { text: output }, { quoted: m });

    } catch (err) {
      console.error("Song detection error:", err);
      reply("❌ An error occurred while detecting the song.");
    }
  }
}];
