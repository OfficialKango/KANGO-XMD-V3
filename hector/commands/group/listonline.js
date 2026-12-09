const fs = require('fs'); 
const { sleep } = require('../../../kango/myfunc');
const { generateProfilePicture } = require('@whiskeysockets/baileys');
const isAdmin = require('../../../kango/isAdmin');
const { getIdentityDisplay } = isAdmin;

module.exports = [{
  command: ['listonline', 'onlinemembers'],
  operate: async (context) => {
    const { m, mess, args, store, Kango, reply } = context;
    if (!m.isGroup) return reply(mess.group);
    
    let id = args && /\d+\-\d+@g.us/.test(args[0]) ? args[0] : m.chat;
    let presences = store.presences[id];
    
    if (!presences) {
      return reply('*No online members detected in this group.*');
    }

    let online = [...new Set([...Object.keys(presences), Kango.user.id])];
    const mentions = [];
    const lines = [];
    for (const jid of online) {
      const identity = await getIdentityDisplay(Kango, jid);
      if (identity.mentionJid) mentions.push(identity.mentionJid);
      lines.push(`${lines.length + 1}. ${identity.label}`);
    }
    await Kango.sendMessage(m.chat, { text: '*ONLINE MEMBERS IN THIS GROUP*\n\n' + lines.join('\n'), mentions }, { quoted: m });
  }
}];