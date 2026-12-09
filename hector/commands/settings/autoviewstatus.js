function hi() {
  console.log("Hello World!");
}

const fs = require("fs");
const fsp = fs.promises;
module.exports = [{
  command: ["autoviewstatus", "autostatusview"],
  operate: async ({
    Kango: _0x45c779,
    m: _0x323fe2,
    reply: _0xf4835e,
    args: _0x41e226,
    prefix: _0x4fb4b6,
    command: _0xd08b52,
    isCreator: _0x7779f9,
    mess: _0x371ffe,
    db: _0x120702,
    botNumber: _0x406a4a
  }) => {
    if (!_0x7779f9) {
      return _0xf4835e(_0x371ffe.owner);
    }
    if (_0x41e226.length < 1) {
      return _0xf4835e("Example: " + (_0x4fb4b6 + _0xd08b52) + " on/off");
    }
    const _0x257ece = ["on", "off"];
    const _0x435b7d = _0x41e226[0].toLowerCase();
    if (!_0x257ece.includes(_0x435b7d)) {
      return _0xf4835e("Invalid option");
    }
    _0x120702.data.settings.autoviewstatus = _0x435b7d === "on";
    if (global.dbToken) {
      await global.writeDB();
    }
    _0xf4835e("Auto status view " + (_0x435b7d === "on" ? "enabled" : "disabled") + " successfully");
  }
}];