const fs = require('fs'); 
const { sleep } = require('../../../kango/myfunc');
const { generateProfilePicture } = require('@whiskeysockets/baileys');
const isAdmin = require('../../../kango/isAdmin'); // Import once at the top

module.exports = [{
    command: ['hidetag', 'tag'], 
    operate: async (context) => {
        const { m, mess, participants, Kango, reply } = context;

        if (!m.isGroup) return reply(mess.group);

        const quotedText = m.quoted ? m.quoted.text : null;
        const providedText = m.text?.split(" ").slice(1).join(" ") || null;
        const textToSend = quotedText || providedText || "No message provided.";

        await Kango.sendMessage(
            m.chat,
            {
                text: textToSend,
                mentions: participants.map(a => a.id),
            },
            {
                quoted: m,
            }
        );
    }
}];