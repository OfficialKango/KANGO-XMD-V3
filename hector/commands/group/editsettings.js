const fs = require('fs'); 
const { sleep } = require('../../../kango/myfunc');
const { generateProfilePicture } = require('@whiskeysockets/baileys');
const isAdmin = require('../../../kango/isAdmin'); // Import once at the top

module.exports = [{
    command: ['editsettings', 'editinfo'],
    operate: async (context) => {
        const { m, mess, args, isCreator, Kango, prefix, command, reply } = context;
        if (!m.isGroup) return reply(mess.group);
        
        const { isSenderAdmin, isBotAdmin } = await isAdmin(Kango, m.chat, m.sender, m);
        if (!isBotAdmin) return reply("⚠️ Bot needs to be admin!");
        if (!isSenderAdmin && !isCreator) return reply("❌ Only admins can use this command.");

        if (args[0] === "on") {
            await Kango.groupSettingUpdate(m.chat, "unlocked").then(
                (res) => reply(`*Successful, members can edit group info*`)
            );
        } else if (args[0] === "off") {
            await Kango.groupSettingUpdate(m.chat, "locked").then((res) =>
                reply(`*Successful, members cannot edit group info*`)
            );
        } else {
            reply(`Example ${prefix + command} on/off`);
        }
    }
}];