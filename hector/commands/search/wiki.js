const { acr } = require('../../../kango/shazam');
const fetch = require('node-fetch');
const axios = require('axios');
const fs = require('fs');
const moment = require('moment-timezone');
const yts = require('yt-search');

module.exports = [{
  command: ["wiki", "wikipedia"],
  operate: async ({ Kango: sock, m, reply, text }) => {
    if (!text) return reply("*Please provide a search term*\nExample: .wiki Elon Musk");

    await sock.sendMessage(m.chat, {
      react: { text: "📚", key: m.key }
    });

    try {
      const res = await axios.get(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(text)}`);
      const data = res.data;

      if (data.extract) {
        let response = `*${data.title}*\n\n${data.extract}`;
        if (data.content_urls?.desktop?.page) {
          response += `\n\n🔗 More info: ${data.content_urls.desktop.page}`;
        }
        reply(response);
      } else {
        reply("*No results found on Wikipedia for:* " + text);
      }
    } catch (err) {
      console.error("Wikipedia error:", err.message);
      reply("*Failed to fetch from Wikipedia. Try again later.*");
    }
  }
}];