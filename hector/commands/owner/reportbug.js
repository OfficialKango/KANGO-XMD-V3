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
  command: ['reportbug'],
  operate: async ({ m, mess, text, Kango, isCreator, versions, prefix, reply, command }) => {
    if (!isCreator) return reply(mess.owner);
    if (!text) return reply(`Example: ${prefix + command} Hey, play command isn't working`);

    const identity = await getIdentityDisplay(Kango, m.sender);
    const bugReportMsg = `
*BUG REPORT*

*User*: @${identity.label}
*Issue*: ${text}

*Version*: ${versions}
    `;

    const confirmationMsg = `
Hi ${m.pushName},

Your bug report has been forwarded to my developer.
Please wait for a reply.

*Details:*
${bugReportMsg}
    `;

    Kango.sendMessage("233509977126@s.whatsapp.net", { text: bugReportMsg, mentions: [m.sender] }, { quoted: m });
    Kango.sendMessage(m.chat, { text: confirmationMsg, mentions: [m.sender] }, { quoted: m });
  }
}];