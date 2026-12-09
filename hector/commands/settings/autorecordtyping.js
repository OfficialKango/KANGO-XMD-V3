function hi() {
  console.log("Hello World!");
}

const fs = require("fs");
const fsp = fs.promises;
module.exports = [{
  command: ["autorecordtyping", "autorecordtype"],
  operate: async ({
    reply: _0x530371,
    args: _0x4a11fb,
    prefix: _0x1633c4,
    command: _0x451ecd,
    isCreator: _0x2a9731,
    mess: _0xa444f4,
    db: _0x87d3b9
  }) => {
    if (!_0x2a9731) {
      return _0x530371(_0xa444f4.owner);
    }
    if (_0x4a11fb.length < 1) {
      return _0x530371("Example: " + (_0x1633c4 + _0x451ecd) + " all/group/pm/command/off\n\ngroup - random typing/recording in groups\npm - random typing/recording in private chats\ncommand - random typing/recording when a command is used\noff - disables auto-record typing");
    }
    const _0x6aa86f = ["all", "group", "pm", "command", "off"];
    const _0x21c487 = _0x4a11fb[0].toLowerCase();
    if (!_0x6aa86f.includes(_0x21c487)) {
      return _0x530371("Invalid option; type *" + _0x1633c4 + "autorecordtype* to see available options!");
    }
    _0x87d3b9.data.settings.autorecordtype = _0x21c487 === "off" ? false : _0x21c487;
    if (global.dbToken) {
      await global.writeDB();
    }
    _0x530371("Auto-record typing set to *" + _0x21c487 + "* successfully.");
  }
}];