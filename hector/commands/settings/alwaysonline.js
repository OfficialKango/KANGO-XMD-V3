function hi() {
  console.log("Hello World!");
}

const fs = require("fs");
const fsp = fs.promises;
module.exports = [{
  command: ["alwaysonline"],
  operate: async ({
    Kango: _0x42e279,
    m: _0x13a2cf,
    reply: _0x3c0573,
    args: _0x3db465,
    prefix: _0x396b29,
    command: _0x44597b,
    isCreator: _0x320b9d,
    mess: _0x348ce3,
    db: _0x2b318d,
    botNumber: _0x3ad0b8
  }) => {
    if (!_0x320b9d) {
      return _0x3c0573(_0x348ce3.owner);
    }
    if (_0x3db465.length < 1) {
      return _0x3c0573("Example: " + (_0x396b29 + _0x44597b) + " on/off");
    }
    const _0x27e93f = ["on", "off"];
    const _0x50fcaa = _0x3db465[0].toLowerCase();
    if (!_0x27e93f.includes(_0x50fcaa)) {
      return _0x3c0573("Invalid option");
    }
    _0x2b318d.data.settings.alwaysonline = _0x50fcaa === "on";
    if (global.dbToken) {
      await global.writeDB();
    }
    _0x3c0573("Always-online " + (_0x50fcaa === "on" ? "enabled" : "disabled") + " successfully");
  }
}];