const fetch = require('node-fetch'); 
const fs = require("fs");
const axios = require('axios');
const { exec } = require('child_process');
const { getRandom } = require('../../../kango/myfunc');
const { toMp3, audioToVideo } = require("../../../kango/converter"); 
const path = require('path');
const { getDevice } = require('@whiskeysockets/baileys');

module.exports = [{
  command: ["obfuscate"],
  operate: async ({
    m,
    text,
    reply,
    prefix,
    command
  }) => {
    if (!text) {
      return reply(`*Usage: ${prefix}${command} [your javascript code]*`);
    }
    try {
      const apiUrl = `https://apis.davidcyriltech.my.id/obfuscate?code=${encodeURIComponent(text)}`;
      const response = await fetch(apiUrl);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: "Unable to parse error response" }));
        return reply(`API request failed with status ${response.status}: ${errorData.message || response.statusText}`);
      }

      const data = await response.json();

      if (data.success) {
        reply("```javascript\n" + data.result.obfuscated_code.code + "\n```"); // Sends obfuscated code within backticks.
      } else {
        reply(data.message || "API request failed.");
      }
    } catch (error) {
      console.error("Error obfuscating code:", error);
      reply("An error occurred while obfuscating the code.");
    }
  }
}];
