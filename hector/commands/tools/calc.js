const fetch = require('node-fetch'); 
const fs = require("fs");
const axios = require('axios');
const { exec } = require('child_process');
const { getRandom } = require('../../../kango/myfunc');
const { toMp3, audioToVideo } = require("../../../kango/converter"); 
const path = require('path');
const { getDevice } = require('@whiskeysockets/baileys');

module.exports = [{
  command: ["calc"],
  operate: async ({
    Kango: _0x56a354, // Assuming 'Kango' is your messaging object
    m,
    text,
    reply,
    prefix,
    command
  }) => {
    // React with a calculator emoji when the command is received
    await _0x56a354.sendMessage(m.chat, {
      react: {
        text: "🧮",
        key: m.key
      }
    });

    if (!text) {
      await _0x56a354.sendMessage(m.chat, {
        react: {
          text: "❓",
          key: m.key
        }
      });
      return reply(`*Usage: ${prefix}${command} [your calculation]*`);
    }
    try {
      const expression = text.trim(); // Remove extra whitespace
      const apiUrl = `https://apis.davidcyriltech.my.id/tools/calculate?expr=${encodeURIComponent(expression)}`;
      const response = await fetch(apiUrl);

      if (!response.ok) {
        await _0x56a354.sendMessage(m.chat, {
          react: {
            text: "⚠️",
            key: m.key
          }
        });
        const errorData = await response.json().catch(() => ({ message: "Unable to parse error response" }));
        return reply(`API request failed with status ${response.status}: ${errorData.message || response.statusText}`);
      }

      const data = await response.json();

      if (data.success) {
        await _0x56a354.sendMessage(m.chat, {
          react: {
            text: "✅",
            key: m.key
          }
        });
        reply(`Result of ${data.expression}: ${data.result}`);
      } else {
        await _0x56a354.sendMessage(m.chat, {
          react: {
            text: "❌",
            key: m.key
          }
        });
        reply(data.message || "API request failed.");
      }
    } catch (error) {
      console.error("Error calculating:", error);
      await _0x56a354.sendMessage(m.chat, {
        react: {
          text: "🚫",
          key: m.key
        }
      });
      reply("An error occurred while performing the calculation.");
    }
  }
}];
