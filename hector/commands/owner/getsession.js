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
const { exportAuthCredentials } = require('../../../lib/authState');

module.exports = [{
  command: ['getsession'],
  operate: async ({ Kango, m, reply, isCreator, mess }) => {
    if (!isCreator) return reply(mess.owner);
    reply("*Fetching session file...*");

    if (global.SESSION_ID) {
      Kango.sendMessage(
        m.chat,
        {
          text: `${global.SESSION_ID}`,
        },
        {
          quoted: m,
        }
      );
    }

    try {
      const botxp = await exportAuthCredentials('main', path.resolve(process.cwd(), 'session'));
      await Kango.sendMessage(
        m.chat,
        {
          document: botxp,
          mimetype: "application/json",
          fileName: "creds.json",
        },
        { quoted: m }
      );
    } catch (error) {
      await reply('❌ Could not export the saved session: ' + error.message);
    }
  }
}];