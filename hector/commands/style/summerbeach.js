const { ephoto } = require('../../../kango/ephoto');
module.exports = [{
  command: ["summerbeach"],
  operate: async ({ m, args, reply, Kango, prefix, mess }) => {
    let q = args.join(" ");
    if (!q) {
      return reply(`*Example: ${prefix}summerbeach hector*`);
    }

    const link = "https://en.ephoto360.com/write-in-sand-summer-beach-online-free-595.html";

    try {
      let result = await ephoto(link, q);
      await Kango.sendMessage(
        m.chat,
        { image: { url: result }, caption: `${mess.success}` },
        { quoted: m }
      );
    } catch (error) {
      console.error("Error in summerbeach command:", error);
      reply("*An error occurred while generating the effect.*");
    }
  },
}];