const { ephoto } = require('../../../kango/ephoto');
module.exports = [{
  command: ["luxurygold"],
  operate: async ({ m, args, reply, Kango, prefix, mess }) => {
    let q = args.join(" ");
    if (!q) {
      return reply(`*Example: ${prefix}luxurygold hector*`);
    }

    const link = "https://en.ephoto360.com/create-a-luxury-gold-text-effect-online-594.html";

    try {
      let result = await ephoto(link, q);
      await Kango.sendMessage(
        m.chat,
        { image: { url: result }, caption: `${mess.success}` },
        { quoted: m }
      );
    } catch (error) {
      console.error("Error in luxurygold command:", error);
      reply("*An error occurred while generating the effect.*");
    }
  },
}];