const { acr } = require('../../../kango/shazam');
const fetch = require('node-fetch');
const axios = require('axios');
const fs = require('fs');
const moment = require('moment-timezone');
const yts = require('yt-search');

module.exports = [{
  command: ['lyrics'],
  operate: async ({ m, text, Kango, reply }) => {
    if (!text) return reply("Provide a song name.");
    
    try {
      const apiUrl = `https://xploader-api.vercel.app/lyrics?query=${encodeURIComponent(text)}`;
      const response = await fetch(apiUrl);
      const result = await response.json();

      if (!result.length || !result[0].song || !result[0].artist || !result[0].lyrics) throw new Error();

      Kango.sendMessage(m.chat, {
        text: `🎵 *Lyrics for:* ${result[0].song} - ${result[0].artist}\n\n${result[0].lyrics}`
      }, { quoted: m });
    } catch (error) {
      console.error('❌ Unable to fetch lyrics:', error);
      reply("❌ Unable to fetch lyrics.");
    }
  }
}];