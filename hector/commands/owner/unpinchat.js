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
  command: ["unpinchat"],
  operate: async ({ Kango: David, m, reply, isCreator }) => {
    if (!isCreator) return reply('This command is for the owner only.');

    try {
      await David.chatModify({ pin: false }, m.chat);
      await David.sendMessage(m.chat, {
        react: {
          text: `✅`,
          key: m.key
        }
      });
    } catch (error) {
      console.error("Error unpinning chat:", error);
      reply('Failed to unpin the chat.');
    }
  }
}];