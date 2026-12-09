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
const { getIdentityDisplay } = require('../../../kango/isAdmin');

module.exports = [{
  command: ["listblock"],
  operate: async ({ Kango: David, reply, isCreator, m }) => {
    if (!isCreator) return reply("For My Owner Only");

    try {
      const block = await David.fetchBlocklist();
      if (!block || block.length === 0) {
        return reply("List Block:\n\n*0* Blocked");
      }

      const lines = [];
      const mentions = [];
      for (const jid of block) {
        const identity = await getIdentityDisplay(David, jid);
        lines.push('• ' + identity.label);
        if (identity.mentionJid) mentions.push(identity.mentionJid);
      }
      await David.sendMessage(m.chat, { text: `List Block:\n\n*${block.length}* Blocked\n${lines.join('\n')}`, mentions });
    } catch (error) {
      console.error("Error fetching block list:", error);
      reply("Failed to retrieve block list.");
    }
  }
}];