const fs = require('fs'); 
const { sleep } = require('../../../kango/myfunc');
const { generateProfilePicture } = require('@whiskeysockets/baileys');
const isAdmin = require('../../../kango/isAdmin');
const { resolvePNJid } = isAdmin;

module.exports = [{
  command: ['grouplink'],
  operate: async ({ Kango, m, reply, mess, groupMetadata }) => {
    if (!m.isGroup) return reply(mess.group);

    try {
      let response = await Kango.groupInviteCode(m.chat);
      const ownerJid = groupMetadata.owner;
      const ownerPhone = ownerJid && ownerJid.endsWith('@lid') ? await resolvePNJid(Kango, ownerJid) : ownerJid;
      const ownerLabel = ownerPhone && ownerPhone.endsWith('@s.whatsapp.net') ? '+' + ownerPhone.split('@')[0] : 'Hidden by WhatsApp privacy';
      Kango.sendText(
        m.chat,
        `*GROUP LINK*\n\n` +
        `*NAME:* ${groupMetadata.subject}\n` +
        `*OWNER:* ${ownerLabel}\n` +
        `*ID:* ${groupMetadata.id}\n` +
        `*LINK:* https://chat.whatsapp.com/${response}\n` +
        `*MEMBERS:* ${groupMetadata.participants.length}`,
        m,
        {
          detectLink: true,
        }
      );
    } catch (err) {
      reply("`Link sharing is disabled by Admins.`");
    }
  }
}];