const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const https = require('https');
const AdmZip = require("adm-zip");
const axios = require("axios");
const { sleep } = require('../../../kango/myfunc');
const { promisify } = require('util');
const { exec } = require('child_process');
const execAsync = promisify(exec);
const { generateProfilePicture } = require('@whiskeysockets/baileys');
const { relayViewOnce } = require('../../../kango/viewonce'); 
const statusModule = require('../../../kango/status');

module.exports = [{
  command: ["active"],
  operate: async ({ Kango, m, reply, prefix }) => {
    try {
      // Capture the current timestamp at the start
      const startTimestamp = Date.now();

      // Send a message to indicate the bot is alive
      await Kango.sendMessage(m.chat, { text: "🚀 Checking Bot Status..." });

      const botInfo = {
        name: "KANGO-XMD",
        version: "2.4.2 🚀",
        uptime: process.uptime(),
        memoryUsage: process.memoryUsage().heapUsed / 1024 / 1024,
        // Use the difference between start time and end time for responseTime
        responseTime: Date.now() - startTimestamp
      };

      const formatUptime = (seconds) => {
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const remainingSeconds = Math.floor(seconds % 60);
        return `${hours}h ${minutes}m ${remainingSeconds}s`;
      };

      const formattedUptime = formatUptime(botInfo.uptime);

      // Constructing the bot's status message
      const statusMessage = `
💬 *Hello! I'm ${botInfo.name}* I'm fully operating 24/7 on your behalf!😎

⏰ *ᴜᴘᴛɪᴍᴇ:* ${formattedUptime} 🕒
💾 *ᴍᴇᴍᴏʀʏ ᴜsᴀɢᴇ:* ${botInfo.memoryUsage.toFixed(2)} MB 📊
⚡ *ʀᴇsᴘᴏɴᴄᴇ ᴛɪᴍᴇ:* ${botInfo.responseTime}ms 🏃‍♂️
🔧 *ʙᴏᴛ ᴠᴇʀsɪᴏɴ:* ${botInfo.version} 🔝

💡 _I'm here, alive, and ready to assist you with anything! Just type your command! 🤖💬_
      `.trim();

      // Sending the status message
      await Kango.sendMessage(m.chat, {
        text: statusMessage
      }, {
        quoted: m
      });
    } catch (error) {
      console.error("Error fetching bot status:", error);
      reply("❌ Oops! Something went wrong while checking my status. Here's the error: " + error.message);
    }
  }
}];