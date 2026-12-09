const fetch = require('node-fetch'); 
const fs = require("fs");
const axios = require('axios');
const { exec } = require('child_process');
const { getRandom } = require('../../../kango/myfunc');
const { toMp3, audioToVideo } = require("../../../kango/converter"); 
const path = require('path');
const { getDevice } = require('@whiskeysockets/baileys');

module.exports = [{
  command: ["checktime"],
  operate: async ({ Kango, m, reply, text, prefix, command }) => {
    // React with loading emoji first
    await Kango.sendMessage(m.chat, {
      react: {
        text: "⏳",
        key: m.key
      }
    });

    if (!text) {
      await Kango.sendMessage(m.chat, {
        react: {
          text: "❌",
          key: m.key
        }
      });
      return reply(`*Usage:* ${prefix}${command} [country or city name]\n\nExample: ${prefix}${command} India`);
    }

    const timezones = {
      ghana: "Africa/Accra",
      india: "Asia/Kolkata",
      nigeria: "Africa/Lagos",
      usa: "America/New_York",
      uk: "Europe/London",
      canada: "America/Toronto",
      australia: "Australia/Sydney",
      japan: "Asia/Tokyo",
      germany: "Europe/Berlin",
      france: "Europe/Paris",
      china: "Asia/Shanghai",
      russia: "Europe/Moscow",
      brazil: "America/Sao_Paulo",
      kenya: "Africa/Nairobi",
      southafrica: "Africa/Johannesburg"
    };

    try {
      const input = text.trim().toLowerCase().replace(/\s+/g, '');
      const zone = timezones[input] || text.trim();
      const query = encodeURIComponent(zone);
      const apiUrl = `https://timeapi.io/api/Time/current/zone?timeZone=${query}`;

      const response = await fetch(apiUrl);

      if (!response.ok) {
        await Kango.sendMessage(m.chat, {
          react: {
            text: "❌",
            key: m.key
          }
        });
        return reply(`Failed to fetch time for *${text}*.`);
      }

      const data = await response.json();

      if (!data || !data.dateTime) {
        await Kango.sendMessage(m.chat, {
          react: {
            text: "❌",
            key: m.key
          }
        });
        return reply(`Time data not found for "*${text}*".`);
      }

      const time = new Date(data.dateTime);
      const formattedTime = time.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
      const formattedDate = time.toDateString();

      await Kango.sendMessage(m.chat, {
        react: {
          text: "✅",
          key: m.key
        }
      });

      reply(`Current time in *${text}*:\n*${formattedTime}* (${formattedDate})`);
    } catch (error) {
      console.error("Time fetch error:", error);
      await Kango.sendMessage(m.chat, {
        react: {
          text: "❌",
          key: m.key
        }
      });
      reply("An error occurred while fetching the time.");
    }
  }
}];
