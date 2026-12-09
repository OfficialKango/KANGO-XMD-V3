const fs = require('fs'); 
const { sleep } = require('../../../kango/myfunc');
const { generateProfilePicture } = require('@whiskeysockets/baileys');
const isAdmin = require('../../../kango/isAdmin'); // Import once at the top

module.exports = [{
  command: ['setppgroup'],
  operate: async ({ m, reply, mess, isCreator, Kango, quoted, mime, prefix, command, args }) => {
    if (!m.isGroup) return reply(mess.group);
    
    const { isSenderAdmin, isBotAdmin } = await isAdmin(Kango, m.chat, m.sender, m);
    if (!isBotAdmin) return reply("⚠️ Bot needs to be admin!");
    if (!isSenderAdmin && !isCreator) return reply("❌ Only admins can use this command.");

    if (!quoted) return reply(`*Send or reply to an image with the caption ${prefix + command}*`);
    if (!/image/.test(mime)) return reply(`*Send or reply to an image with the caption ${prefix + command}*`);
    if (/webp/.test(mime)) return reply(`*Send or reply to an image with the caption ${prefix + command}*`);

    const medis = await Kango.downloadAndSaveMediaMessage(quoted, "ppbot.jpeg");
    if (args[0] === "full") {
      const { img } = await generateProfilePicture(medis);
      await Kango.query({
        tag: "iq",
        attrs: {
          to: m.chat,
          type: "set",
          xmlns: "w:profile:picture",
        },
        content: [
          {
            tag: "picture",
            attrs: {
              type: "image",
            },
            content: img,
          },
        ],
      });
      fs.unlinkSync(medis);
      reply("Group profile picture has been successfully set.");
    } else {
      await Kango.updateProfilePicture(m.chat, { url: medis });
      fs.unlinkSync(medis);
      reply("Group profile picture has been successfully updated.");
    }
  }
}];