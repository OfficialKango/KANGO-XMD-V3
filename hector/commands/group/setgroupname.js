const fs = require('fs'); 
const { sleep } = require('../../../kango/myfunc');
const { generateProfilePicture } = require('@whiskeysockets/baileys');
const isAdmin = require('../../../kango/isAdmin'); // Import once at the top

module.exports = [{
    command: ['setgroupname', 'setgcname'],
    operate: async (context) => {
        const { m, mess, text, isCreator, Kango, reply } = context;
        if (!m.isGroup) return reply(mess.group);
        
        const { isSenderAdmin, isBotAdmin } = await isAdmin(Kango, m.chat, m.sender, m);
        if (!isBotAdmin) return reply("⚠️ Bot needs to be admin!");
        if (!isSenderAdmin && !isCreator) return reply("❌ Only admins can use this command.");
        if (!text) return reply("*Desired groupname?*");

        await Kango.groupUpdateSubject(m.chat, text);
        reply(mess.done);
    }
}];