function hi() {
  console.log("Hello World!");
}

const fs = require("fs");
const fsp = fs.promises;
module.exports = [{
  command: ["welcome"],
  operate: async ({
    Kango: _0x1aefb9,
    m: _0x5bd995,
    reply: _0x4c1ab0,
    args: _0x31f4f0,
    prefix: _0x34fe16,
    command: _0x443ec7,
    isCreator: _0x497082,
    mess: _0x2ab31c,
    db: _0x40ffc5,
    botNumber: _0xa7ebad
  }) => {
    if (!_0x497082) {
      return _0x4c1ab0(_0x2ab31c.owner);
    }
    if (_0x31f4f0.length < 1) {
      return _0x4c1ab0("Example: " + (_0x34fe16 + _0x443ec7) + " on/off");
    }
    const _0xf2ccdd = ["on", "off"];
    const _0x488f80 = _0x31f4f0[0].toLowerCase();
    if (!_0xf2ccdd.includes(_0x488f80)) {
      return _0x4c1ab0("Invalid option");
    }
    _0x40ffc5.data.settings.welcome = _0x488f80 === "on";
    if (global.dbToken) {
      await global.writeDB();
    }
    _0x4c1ab0("Group welcome/left messages " + (_0x488f80 === "on" ? "enabled" : "disabled") + " successfully");
  }
}];