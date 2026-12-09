module.exports = [{
  command: ["antideletestatus"],
  operate: async ({ args, reply, prefix, command, isCreator, mess, db }) => {
    if (!isCreator) return reply(mess.owner);
    const choice = String(args?.[0] || "").toLowerCase();
    if (!["on", "off"].includes(choice)) {
      return reply(`Usage: ${prefix}${command} on/off\n\nWhen enabled, statuses captured by the bot are sent to its own DM if the poster deletes them.`);
    }
    db.data.settings.antideletestatus = choice === "on";
    if (global.dbToken && typeof global.writeDB === "function") await global.writeDB();
    return reply(`Anti-delete status ${choice === "on" ? "enabled" : "disabled"}.`);
  }
}];
