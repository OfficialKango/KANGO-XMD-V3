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
  command: ["clearchat"],
  operate: async ({ Kango: Adiza, m }) => {
    try {
      await Adiza.chatModify(
        {
          delete: true,
          lastMessages: [{ key: m.key, messageTimestamp: m.messageTimestamp }]
        },
        m.chat
      );

      await Adiza.sendMessage(m.chat, {
        react: { text: "✅", key: m.key }
      });
    } catch (error) {
      console.error("Error clearing chat:", error);
    }
  }
}];