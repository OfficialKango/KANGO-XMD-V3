function hi() {
  console.log("Hello World!");
}

const fs = require("fs");
const fsp = fs.promises;
module.exports = [{
  command: ["setstatusemoji", "statusemoji"],
  operate: async ({
    reply: _0x51970a,
    args: _0x159e5b,
    prefix: _0x10ad06,
    command: _0x2ea710,
    db: _0x2f0139,
    isCreator: _0x45abbd,
    mess: _0x56c56f
  }) => {
    if (!_0x45abbd) {
      return _0x51970a(_0x56c56f.owner);
    }
    if (_0x159e5b.length < 1) {
      return _0x51970a("Example: " + (_0x10ad06 + _0x2ea710) + " 🧡\n\n- This will change the bot's status reaction emoji to *🧡*");
    }
    const _0x5446e0 = _0x159e5b[0];
    if (!/^\p{Emoji}$/u.test(_0x5446e0)) {
      return _0x51970a("⚠️ Please provide a single valid emoji.");
    }
    _0x2f0139.data.settings.statusemoji = _0x5446e0;
    _0x51970a("✅ Status reaction emoji changed to *" + _0x5446e0 + "* successfully.");
    if (global.dbToken) {
      await global.writeDB();
    }
  }
}];