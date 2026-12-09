const { ephoto } = require('../../../kango/ephoto');
module.exports = [{
  command: ["deletingtext"],
  operate: async ({ m, args, reply, Kango, prefix, mess }) => {
    let q = args.join(" ");
    if (!q) {
      return reply(`*Example: ${prefix}deletingtext hector*`);
    }

    const link = "https://en.ephoto360.com/create-eraser-deleting-text-effect-online-717.html";

    try {
      let result = await ephoto(link, q);
      await Kango.sendMessage(
        m.chat,
        { image: { url: result }, caption: `${mess.success}` },
        { quoted: m }
      );
    } catch (error) {
      console.error("Error in deletingtext command:", error);
      reply("*An error occurred while generating the effect.*");
    }
  },
}];