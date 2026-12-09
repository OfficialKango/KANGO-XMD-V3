function hi() {
  console.log("Hello World!");
}

const fs = require("fs");
const fsp = fs.promises;
module.exports = [{
  command: ["setmenu", "menustyle"],
  operate: async ({
    reply: _0x13c4b7,
    args: _0x55cec7,
    prefix: _0x4fb11f,
    command: _0xd851e0,
    db: _0x1c1af5,
    isCreator: _0x726509,
    mess: _0x34999c
  }) => {
    if (!_0x726509) {
      return _0x13c4b7(_0x34999c.owner);
    }
    if (_0x55cec7.length < 1) {
      return _0x13c4b7("Example: " + (_0x4fb11f + _0xd851e0) + " 2\n\nOptions:\n1 = Document menu (Android only)\n2 = Text only menu (Android & iOS)\n3 = Image menu with context (Android & iOS)\n4 = Image menu (Android & iOS)\n5 = Footer/faded menu\n6 = Payment menu");
    }
    const _0x18e348 = ["1", "2", "3", "4", "5", "6"];
    const _0xe71240 = _0x55cec7[0];
    if (!_0x18e348.includes(_0xe71240)) {
      return _0x13c4b7("⚠️ Invalid menu style. Use a number between *1-6*.");
    }
    _0x1c1af5.data.settings.menustyle = _0xe71240;
    _0x13c4b7("✅ Menu style changed to *" + _0xe71240 + "* successfully.");
    if (global.dbToken) {
      await global.writeDB();
    }
  }
}];