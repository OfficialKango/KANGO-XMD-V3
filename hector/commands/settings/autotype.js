function hi() {
  console.log("Hello World!");
}

const fs = require("fs");
const fsp = fs.promises;
module.exports = [{
  command: ["autotype", "autotyping"],
  operate: async ({
    reply: _0x1c714f,
    args: _0x3e56d2,
    prefix: _0x2a09c6,
    command: _0x5512f2,
    isCreator: _0x282c2c,
    mess: _0x5f094b,
    db: _0x7ee98d
  }) => {
    if (!_0x282c2c) {
      return _0x1c714f(_0x5f094b.owner);
    }
    if (_0x3e56d2.length < 1) {
      return _0x1c714f("Example: " + (_0x2a09c6 + _0x5512f2) + " all/group/pm/command/off\n\ngroup - typing in groups\npm - typing in private chats\ncommand - typing when a command is used\noff - disables autotyping");
    }
    const _0x100ccc = ["all", "group", "pm", "command", "off"];
    const _0x2745f7 = _0x3e56d2[0].toLowerCase();
    if (!_0x100ccc.includes(_0x2745f7)) {
      return _0x1c714f("Invalid option; type *" + _0x2a09c6 + "autotype* to see available options!");
    }
    _0x7ee98d.data.settings.autotype = _0x2745f7 === "off" ? false : _0x2745f7;
    if (global.dbToken) {
      await global.writeDB();
    }
    _0x1c714f("Auto-typing set to *" + _0x2745f7 + "* successfully.");
  }
}];