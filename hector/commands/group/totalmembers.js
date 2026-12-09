const fs = require('fs'); 
const { sleep } = require('../../../kango/myfunc');
const { generateProfilePicture } = require('@whiskeysockets/baileys');
const isAdmin = require('../../../kango/isAdmin'); // Import once at the top

module.exports = [{
  command: ['totalmembers'],
  operate: async ({ Kango, m, reply, mess, participants, groupMetadata }) => {
    if (!m.isGroup) return reply(mess.group);

    await Kango.sendMessage(
      m.chat,
      {
        text: `*GROUP:* ${groupMetadata.subject}\n*TOTAL MEMBERS:* ${participants.length}`,
      },
      { quoted: m, ephemeralExpiration: 86400 }
    );
  }
}];