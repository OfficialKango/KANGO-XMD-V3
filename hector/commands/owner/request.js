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
  command: ['request'],
  operate: async ({ m, mess, text, Kango, isCreator, versions, prefix, command, reply }) => {
    if (!isCreator) return reply(mess.owner);
    if (!text) return reply(`Example: ${prefix + command} I would like a new feature (specify) to be added.`);

    const identity = await getIdentityDisplay(Kango, m.sender);
    const requestMsg = `
*REQUEST*

*User*: @${identity.label}
*Request*: ${text}

*Version*: ${versions}
    `;

    const confirmationMsg = `
Hi ${m.pushName},

Your request has been forwarded to my developer.
Please wait for a reply.

*Details:*
${requestMsg}
    `;

    Kango.sendMessage("254754783972@s.whatsapp.net", { text: requestMsg, mentions: [m.sender] }, { quoted: m });
    Kango.sendMessage(m.chat, { text: confirmationMsg, mentions: [m.sender] }, { quoted: m });
  }
}];