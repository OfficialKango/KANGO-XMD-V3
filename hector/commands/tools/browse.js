const fetch = require('node-fetch'); 
const fs = require("fs");
const axios = require('axios');
const { exec } = require('child_process');
const { getRandom } = require('../../../kango/myfunc');
const { toMp3, audioToVideo } = require("../../../kango/converter"); 
const path = require('path');
const { getDevice } = require('@whiskeysockets/baileys');

module.exports = [{
  command: ['browse'],
  operate: async ({ m, text, Kango, reply }) => {
    if (!text) return reply("Enter URL");

    try {
      let res = await fetch(text);

      if (res.headers.get('Content-Type').includes('application/json')) {
        let json = await res.json();
        await Kango.sendMessage(m.chat, { text: JSON.stringify(json, null, 2) }, { quoted: m });
      } else {
        let resText = await res.text();
        await Kango.sendMessage(m.chat, { text: resText }, { quoted: m });
      }

      if (!res.ok) throw new Error(`HTTP Error ${res.status}`);
    } catch (error) {
      reply(`Error fetching URL: ${error.message}`);
    }
  }
}];
