function hi() {
  console.log("Hello World!");
}

const fs = require("fs");
const fsp = fs.promises;
module.exports = [{
  command: ["autobio"],
  operate: async ({
    Kango: _0x129501,
    m: _0x524eb3,
    reply: _0x37a79b,
    args: _0x5421a1,
    prefix: _0x18c6a6,
    command: _0x2c7c00,
    isCreator: _0x1db494,
    mess: _0x460ef4,
    db: _0xf01904,
    botNumber: _0x8166b2
  }) => {
    if (!_0x1db494) {
      return _0x37a79b(_0x460ef4.owner);
    }
    if (_0x5421a1.length < 1) {
      return _0x37a79b("Example: " + (_0x18c6a6 + _0x2c7c00) + " on/off");
    }
    const _0x292cfe = ["on", "off"];
    const _0x32089c = _0x5421a1[0].toLowerCase();
    if (!_0x292cfe.includes(_0x32089c)) {
      return _0x37a79b("Invalid option");
    }
    _0xf01904.data.settings.autobio = _0x32089c === "on";
    if (global.dbToken) {
      await global.writeDB();
    }
    _0x37a79b("Auto-bio " + (_0x32089c === "on" ? "enabled" : "disabled") + " successfully");
  }
}];