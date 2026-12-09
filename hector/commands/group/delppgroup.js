const fs = require('fs'); 
const { sleep } = require('../../../kango/myfunc');
const { generateProfilePicture } = require('@whiskeysockets/baileys');
const isAdmin = require('../../../kango/isAdmin'); // Import once at the top

module.exports = [{
    command: ['delppgroup'],
    operate: async (context) => {
        const { m, mess, isCreator, Kango, reply, from } = context;
        if (!m.isGroup) return reply(mess.group);
        
        const { isSenderAdmin, isBotAdmin } = await isAdmin(Kango, m.chat, m.sender, m);
        if (!isBotAdmin) return reply("⚠️ Bot needs to be admin!");
        if (!isSenderAdmin && !isCreator) return reply("❌ Only admins can use this command.");
        
        await Kango.removeProfilePicture(from);
        reply("Group profile picture has been successfully removed.");
    }
}];