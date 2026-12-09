const fs = require('fs'); 
const { sleep } = require('../../../kango/myfunc');
const { generateProfilePicture } = require('@whiskeysockets/baileys');
const isAdmin = require('../../../kango/isAdmin'); // Import once at the top

module.exports = [{
  command: ["antispam1"],
  operate: async (context) => {
    const { m, db, from, isCreator, args, command, reply, Kango } = context;

    if (!m.isGroup) return reply("This command can only be used in groups sir/madam.");
    
    const { isSenderAdmin, isBotAdmin } = await isAdmin(Kango, m.chat, m.sender, m);
    if (!isBotAdmin) return reply("I need to be an admin to enforce antispam1.");
    if (!isSenderAdmin && !isCreator) return reply("Only group admins or the bot owner can toggle this setting.");
    
    if (!args[0]) return reply(`Usage: .${command} <on/off>\nExample: .${command} on`);

    const choice = args[0].toLowerCase();
    if (!["on", "off"].includes(choice)) return reply("Please choose either *on* or *off*.");

    db.data.chats[from].antispam1 = choice === "on";
    return reply(`Antispam1 is now *${choice === "on" ? "enabled" : "disabled"}* in this group🚀.`);
  }
}];