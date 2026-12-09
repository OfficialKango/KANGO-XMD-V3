const fs = require('fs'); 
const { sleep } = require('../../../kango/myfunc');
const { generateProfilePicture } = require('@whiskeysockets/baileys');
const isAdmin = require('../../../kango/isAdmin');
const { getIdentityDisplay } = isAdmin;

module.exports = [{
    command: ['tagall'],
    operate: async (context) => {
        const { m, mess, q, participants, Kango, reply } = context;

        if (!m.isGroup) return reply(mess.group);

        const senderIdentity = await getIdentityDisplay(Kango, m.sender);
        let teks = `*TAGGED BY:* ${senderIdentity.label}\n\n*MESSAGE:* ${q ? q : "No message provided."}\n\n`;
        const mentions = [];
        if (senderIdentity.mentionJid) mentions.push(senderIdentity.mentionJid);
        for (let i = 0; i < participants.length; i++) {
            const member = participants[i];
            const identity = await getIdentityDisplay(Kango, member.id || member.jid || member.lid, member);
            teks += `${i + 1}. ${identity.label}\n`;
            if (identity.mentionJid) mentions.push(identity.mentionJid);
        }

        Kango.sendMessage(
            m.chat,
            {
                text: teks,
                mentions,
            },
            {
                quoted: m,
            }
        );
    }
}];