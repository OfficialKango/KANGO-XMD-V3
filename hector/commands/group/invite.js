const fs = require('fs'); 
const { sleep } = require('../../../kango/myfunc');
const { generateProfilePicture } = require('@whiskeysockets/baileys');
const isAdmin = require('../../../kango/isAdmin'); // Import once at the top

module.exports = [{
    command: ['invite'],
    operate: async (context) => {
        const { m, mess, text, prefix, Kango, reply } = context;

        if (!m.isGroup) return reply(mess.group);
        
        const { isBotAdmin } = await isAdmin(Kango, m.chat, m.sender, m);
        if (!isBotAdmin) return reply("⚠️ Bot needs to be admin!");

        if (!text)
            return reply(
                `*Enter the number you want to invite to this group*\n\nExample :\n${prefix + command} 233509977126`
            );
        if (text.includes("+"))
            return reply(`*Enter the number together without* *+*`);
        if (isNaN(text))
            return reply(
                `*Enter only the numbers with your country code without spaces*`
            );

        let group = m.chat;
        let link = "https://chat.whatsapp.com/" + (await Kango.groupInviteCode(group));

        await Kango.sendMessage(text + "@s.whatsapp.net", {
            text: `*GROUP INVITATION*\n🚀 You're invited to join this group🪀: \n\n${link}`,
            mentions: [m.sender],
        });

        reply(`*Successfully sent invite link*`);
    }
}];