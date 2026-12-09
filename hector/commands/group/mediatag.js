const fs = require('fs'); 
const { sleep } = require('../../../kango/myfunc');
const { generateProfilePicture } = require('@whiskeysockets/baileys');
const isAdmin = require('../../../kango/isAdmin'); // Import once at the top

module.exports = [{
    command: ['mediatag'],
    operate: async (context) => {
        const { m, mess, participants, Kango, reply } = context;
        if (!m.isGroup) return reply(mess.group);
        
        const { isSenderAdmin, isBotAdmin } = await isAdmin(Kango, m.chat, m.sender, m);
        if (!isBotAdmin) return reply("⚠️ Bot needs to be admin!");
        if (!isSenderAdmin) return reply("❌ Only admins can use this command.");

        if (!m.quoted) return reply(`Reply to any media with caption ${prefix + command}`);

        await Kango.copyNForward(m.chat, m.quoted.fakeObj, false, {
          mentions: participants.map((a) => a.id),
        });
    }
}];