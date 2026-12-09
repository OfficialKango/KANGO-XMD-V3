function hi() {
  console.log("Hello World!");
}

const fs = require("fs");
const fsp = fs.promises;
module.exports = [{
  command: ["autorecord", "autorecording"],
  operate: async ({
    reply: _0x4b8381,
    args: _0x5aeed1,
    prefix: _0x785fd2,
    command: _0x26c9f2,
    isCreator: _0x2b9e17,
    mess: _0xdaec55,
    db: _0x19d0e4
  }) => {
    if (!_0x2b9e17) {
      return _0x4b8381(_0xdaec55.owner);
    }
    if (_0x5aeed1.length < 1) {
      return _0x4b8381("Example: " + (_0x785fd2 + _0x26c9f2) + " all/group/pm/command/off\n\ngroup - recording in groups\npm - recording in private chats\ncommand - recording when a command is used\noff - disables auto-recording");
    }
    const _0x4dd177 = ["all", "group", "pm", "command", "off"];
    const _0x452d5b = _0x5aeed1[0].toLowerCase();
    if (!_0x4dd177.includes(_0x452d5b)) {
      return _0x4b8381("Invalid option; type *" + _0x785fd2 + "autorecord* to see available options!");
    }
    _0x19d0e4.data.settings.autorecord = _0x452d5b === "off" ? false : _0x452d5b;
    if (global.dbToken) {
      await global.writeDB();
    }
    _0x4b8381("Auto-record set to *" + _0x452d5b + "* successfully.");
  }
}];