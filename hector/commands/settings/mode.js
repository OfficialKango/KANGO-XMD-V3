function hi() {
  console.log("Hello World!");
}

const fs = require("fs");
const fsp = fs.promises;
module.exports = [{
  command: ["mode"],
  operate: async ({
    Kango,
    m,
    reply,
    args,
    prefix,
    command,
    isCreator,
    mess,
    db,
    botNumber
  }) => {
    if (!isCreator) {
      return reply(mess.owner);
    }
    if (args.length < 1) {
      return reply(
        "Example: " + (prefix + command) + " public/private/group/pm\n\n" +
        "private - sets the bot to private mode\n" +
        "public - sets the bot to public mode\n" +
        "group - sets the bot to be public on groups alone\n" +
        "pm - sets the bot to be public on personal chats alone."
      );
    }
    const validModes = ["private", "public", "group", "pm"];
    const newMode = args[0].toLowerCase();
    if (!validModes.includes(newMode)) {
      return reply("Invalid option. Use: private, public, group or pm");
    }
    db.data.settings.mode = newMode;
    if (global.dbToken) {
      await global.writeDB();
    } else {
      await global.db.write(); // Save locally if no token
    }
    reply("Bot mode set to: *" + newMode + "*");
  }
}];