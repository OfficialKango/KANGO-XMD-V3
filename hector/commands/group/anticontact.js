const fs = require('fs'); 
const { sleep } = require('../../../kango/myfunc');
const { generateProfilePicture } = require('@whiskeysockets/baileys');
const isAdmin = require('../../../kango/isAdmin'); // Import once at the top

module.exports = [{
  command: ["anticontact"],
  operate: async (context) => {
    const { m, db, from, isCreator, args, mess, command, reply, Kango } = context;
    
    if (!m.isGroup) return reply(mess.group);
    
    const { isSenderAdmin, isBotAdmin } = await isAdmin(Kango, m.chat, m.sender, m);
    if (!isBotAdmin) return reply("⚠️ Bot needs to be admin!");
    if (!isSenderAdmin && !isCreator) return reply("❌ Only admins can use this command.");
    
    if (args.length < 1) return reply(`*Usage: .${command} <on/off>*`);
    
    const state = args[0].toLowerCase();
    if (!["on", "off"].includes(state)) return reply("*Invalid state! Use either 'on' or 'off'.*");
    
    db.data.chats[from].anticontact = state === 'on';
    return reply(`*Anticontact has been turned ${state}.*`);
  }
}];