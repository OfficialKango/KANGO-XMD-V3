const fetch = require('node-fetch'); 
const fs = require("fs");
const axios = require('axios');
const { exec } = require('child_process');
const { getRandom } = require('../../../kango/myfunc');
const { toMp3, audioToVideo } = require("../../../kango/converter"); 
const path = require('path');
const { getDevice } = require('@whiskeysockets/baileys');
const { getIdentityDisplay } = require('../../../kango/isAdmin');

module.exports = [{
  command: ['jid'],
  tags: ['tools'],
  help: ['jid'],
  operate: async ({ Kango, m, isGroup, reply, command, prefix }) => {
    let jid;

    if (isGroup) {
      if (m.quoted) {
        jid = m.quoted.sender;
      } else if (m.mentionedJid && m.mentionedJid.length) {
        jid = m.mentionedJid[0];
      } else {
        return reply(`*Please quote or mention someone to get their JID!*\n\n*EG:* ${prefix}${command} @username`);
      }
    } else {
      jid = m.chat;
    }

    const identity = await getIdentityDisplay(Kango, jid);
    await Kango.sendMessage(m.chat, { text: `*WhatsApp Contact:* ${identity.label}`, mentions: identity.mentionJid ? [identity.mentionJid] : [] }, { quoted: m });
  }
}];
