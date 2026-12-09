const { acr } = require('../../../kango/shazam');
const fetch = require('node-fetch');
const axios = require('axios');
const fs = require('fs');
const moment = require('moment-timezone');
const yts = require('yt-search');

module.exports = [{
  command: ["domain-details"],
  operate: async ({ m, text, reply, Kango }) => {
    try {
      const axios = require("axios");
      const domain = text.trim().toLowerCase();

      if (!domain || !/^([a-z0-9]+(-[a-z0-9]+)*\.)+[a-z]{2,}$/.test(domain)) {
        return reply("*Invalid domain format.* Please enter a valid domain like \"example.com\"");
      }

      const url = `https://api.nexoracle.com/details/domain?apikey=MatrixZatKing&q=${encodeURIComponent(domain)}`;
      const res = await axios.get(url);
      const data = res.data;

      if (!data?.result) {
        return reply(`*No details found* for domain: "${domain}". It might not be available.`);
      }

      // Remove duplicates from the result array
      const uniqueSubdomains = [...new Set(data.result)];

      let message = `🔍 *Domain Details for:* "${domain}"\n\n`;
      message += "🌐 *Subdomains:*\n";

      if (uniqueSubdomains.length > 0) {
        uniqueSubdomains.forEach(subdomain => {
          message += `- ${subdomain}\n`;
        });
      } else {
        message += "No subdomains found.\n";
      }

      reply(message);
    } catch (err) {
      console.error("Error fetching domain details:", err);
      reply("*An error occurred* while fetching domain details. Please try again later.");
    }
  }
}];