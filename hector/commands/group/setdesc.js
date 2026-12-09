const fs = require('fs'); 
const { sleep } = require('../../../kango/myfunc');
const { generateProfilePicture } = require('@whiskeysockets/baileys');
const isAdmin = require('../../../kango/isAdmin'); // Import once at the top

module.exports = [{
    command: ['setdesc'],
    operate: async (context) => {
        const { m, mess, text, isCreator, Kango, reply } = context;
        if (!m.isGroup) return reply(mess.group);
        
        const { isSenderAdmin, isBotAdmin } = await isAdmin(Kango, m.chat, m.sender, m);
        if (!isBotAdmin) return reply("⚠️ Bot needs to be admin!");
        if (!isSenderAdmin && !isCreator) return reply("❌ Only admins can use this command.");
        if (!text) return reply("*Please enter a text*");
        
        await Kango.groupUpdateDescription(m.chat, text);
        reply(mess.done);
    }
}];