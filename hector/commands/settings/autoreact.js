function hi() {
  console.log("Hello World!");
}

const fs = require("fs");
const fsp = fs.promises;
module.exports = [{
  command: ["autoreact", "autoreacting"],
  operate: async ({
    reply: _0x50dacd,
    args: _0x4f4155,
    prefix: _0x1e9866,
    command: _0x505446,
    isCreator: _0x46b443,
    mess: _0x435deb,
    db: _0x18dd43
  }) => {
    if (!_0x46b443) {
      return _0x50dacd(_0x435deb.owner);
    }
    if (_0x4f4155.length < 1) {
      return _0x50dacd("Example: " + (_0x1e9866 + _0x505446) + " all/group/pm/command/off\n\nall - reacts to all messages\ngroup - reacts to messages in groups\npm - reacts to private messages\ncommand - reacts when a command is used\noff - disables auto-reaction");
    }
    const _0x5682d0 = ["all", "group", "pm", "command", "off"];
    const _0x18556c = _0x4f4155[0].toLowerCase();
    if (!_0x5682d0.includes(_0x18556c)) {
      return _0x50dacd("Invalid option; type *" + _0x1e9866 + "autoreact* to see available options!");
    }
    _0x18dd43.data.settings.autoreact = _0x18556c === "off" ? false : _0x18556c;
    if (global.dbToken) {
      await global.writeDB();
    }
    _0x50dacd("Auto-reaction set to *" + _0x18556c + "* successfully.");
  }
}];