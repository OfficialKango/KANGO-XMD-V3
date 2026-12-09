function hi() {
  console.log("Hello World!");
}

const fs = require("fs");
const fsp = fs.promises;
module.exports = [{
  command: ["autoread"],
  operate: async ({
    reply: _0x1e7c46,
    args: _0x4b0632,
    prefix: _0x30e105,
    command: _0x46269d,
    isCreator: _0x507943,
    mess: _0x300a14,
    db: _0x3f2e2e
  }) => {
    if (!_0x507943) {
      return _0x1e7c46(_0x300a14.owner);
    }
    if (_0x4b0632.length < 1) {
      return _0x1e7c46("Example: " + (_0x30e105 + _0x46269d) + " all/group/pm/command/off\n\nall - reads all messages\ngroup - reads group messages alone\npm - reads private messages alone\ncommand - reads bot commands only\noff disables autoread");
    }
    const _0x43828d = ["all", "group", "pm", "command", "off"];
    const _0x3cf98f = _0x4b0632[0].toLowerCase();
    if (!_0x43828d.includes(_0x3cf98f)) {
      return _0x1e7c46("Invalid option; type *" + _0x30e105 + "autoread* to see available options!");
    }
    _0x3f2e2e.data.settings.autoread = _0x3cf98f === "off" ? false : _0x3cf98f;
    if (global.dbToken) {
      await global.writeDB();
    }
    _0x1e7c46("Auto-read set to *" + _0x3cf98f + "* successfully.");
  }
}];