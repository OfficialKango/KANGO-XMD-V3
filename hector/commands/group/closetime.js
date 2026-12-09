const fs = require('fs'); 
const { sleep } = require('../../../kango/myfunc');
const { generateProfilePicture } = require('@whiskeysockets/baileys');
const isAdmin = require('../../../kango/isAdmin'); // Import once at the top

module.exports = [{
  command: ['closetime'],
  operate: async (context) => {
    const { m, mess, args, isCreator, Kango, reply } = context;

    if (!m.isGroup) return reply("❌ *This command can only be used in groups.*");
    
    const { isSenderAdmin, isBotAdmin } = await isAdmin(Kango, m.chat, m.sender, m);
    if (!isBotAdmin) return reply("❌ *I need to be an admin to perform this action.*");
    if (!isSenderAdmin && !isCreator) return reply("❌ *You must be a group admin to use this command.*");

    if (!args[0] || !args[1]) {
      return reply("⏰ *Usage: .closetime <duration> <unit>*\n\nExample: `.closetime 10 minutes`\n\nAvailable units: seconds, minutes, hours, days");
    }

    const duration = parseInt(args[0]);
    const unit = args[1].toLowerCase();

    if (isNaN(duration)) return reply("❌ *Duration must be a number.*");

    let timer;
    switch (unit) {
      case "seconds":
        timer = duration * 1000;
        break;
      case "minutes":
        timer = duration * 60000;
        break;
      case "hours":
        timer = duration * 3600000;
        break;
      case "days":
        timer = duration * 86400000;
        break;
      default:
        return reply("❌ *Invalid time unit.*\nAvailable units: seconds, minutes, hours, days");
    }

    reply(`⏳ *Group will be closed in ${duration} ${unit}...*`);

    setTimeout(() => {
      Kango.groupSettingUpdate(m.chat, "announcement");
      reply("✅ *Group is now closed. Only admins can send messages.*");
    }, timer);
  }
}];