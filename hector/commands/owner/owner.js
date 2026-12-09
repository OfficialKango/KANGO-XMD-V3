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
  command: ['owner'],
  operate: async ({ m, Kango, sender }) => {
    try {
      const senderName = await Kango.getName(sender);
      const botName = global.botname;
      const ownerName = global.ownername;
      const ownerNumber = global.ownernumber.replace(/[^0-9]/g, '');
      const contactLink = `wa.me/${ownerNumber}`;
      const PLINK = global.plink;

      const template = `
╭━━━[ *${botName} 𝗗𝗘𝗩𝗘𝗟𝗢𝗣𝗘𝗥* ]━━━╮

👋 Hello, *${senderName}*

🤖 I’m *${botName}*, your multi-functional..
 _WhatsApp Bot Assistant!_

╭─[ *OWNER DETAILS* ]──────────────
│ 🧠 *Name:* ${ownerName}
│ ☎️ *Contact:* ${contactLink}
│ ▶️ *YouTube:* ${ownerName} 
│       ${PLINK}
╰─────────────────────────────╯

> ⚡ *Powered by ${ownerName}*

╰━━━━━━━━━━━━━━━━━━━━━━━━╯`;

      await Kango.sendMessage(
        m.chat,
        { text: template.trim(), mentions: [sender] },
        { quoted: m }
      );
    } catch (error) {
      console.error('Error sending owner message:', error.message);
      await Kango.sendMessage(
        m.chat,
        { text: `*Error:* ${error.message}` },
        { quoted: m }
      );
    }
  },
}];