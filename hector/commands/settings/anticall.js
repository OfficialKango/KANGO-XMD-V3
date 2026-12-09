function hi() {
  console.log("Hello World!");
}

const fs = require("fs");
const fsp = fs.promises;
module.exports = [{
  command: ["anticall"],
  operate: async ({
    reply: _0x1a9c7c,
    args: _0x1c3116,
    prefix: _0x333a6c,
    command: _0x4039cc,
    isCreator: _0x23bc25,
    mess: _0x4f61d7,
    db: _0x415f54
  }) => {
    if (!_0x23bc25) {
      return _0x1a9c7c(_0x4f61d7.owner);
    }
    if (_0x1c3116.length < 1) {
      return _0x1a9c7c("Example: " + (_0x333a6c + _0x4039cc) + " block/decline/off\n\nblock - Declines and blocks callers\ndecline - Declines incoming calls\noff - disables anticall");
    }
    const _0xd64e68 = ["block", "decline", "off"];
    const _0x7f3b0 = _0x1c3116[0].toLowerCase();
    if (!_0xd64e68.includes(_0x7f3b0)) {
      return _0x1a9c7c("Invalid option; type *" + _0x333a6c + "anticall* to see available options!");
    }
    _0x415f54.data.settings.anticall = _0x7f3b0 === "off" ? false : _0x7f3b0;
    if (global.dbToken) {
      await global.writeDB();
    }
    _0x1a9c7c("Anti-call set to *" + _0x7f3b0 + "* successfully.");
  }
}];