function hi() {
  console.log("Hello World!");
}

const fs = require("fs");
const fsp = fs.promises;
module.exports = [{
  command: ["antidelete"],
  operate: async ({
    Kango: _0x202d1f,
    m: _0xe2305c,
    reply: _0x46b4ed,
    args: _0x528db0,
    prefix: _0x282e3c,
    command: _0x58553d,
    isCreator: _0x196871,
    mess: _0x5830af,
    db: _0x35d3fb,
    botNumber: _0x2ee56
  }) => {
    if (!_0x196871) {
      return _0x46b4ed(_0x5830af.owner);
    }
    if (_0x528db0.length < 1) {
      return _0x46b4ed("Example: " + (_0x282e3c + _0x58553d) + " private/chat/off\n\nprivate - sends deleted messages to message yourself\nchat - sends to current chat\noff - disables antidelete");
    }
    const _0x10f8fb = ["private", "chat", "off"];
    const _0x29a004 = _0x528db0[0].toLowerCase();
    if (!_0x10f8fb.includes(_0x29a004)) {
      return _0x46b4ed("Invalid option. Use: private, chat, or off");
    }
    _0x35d3fb.data.settings.antidelete = _0x29a004;
    if (global.dbToken) {
      await global.writeDB();
    }
    _0x46b4ed("Anti-delete mode set to: *" + _0x29a004 + "*");
  }
}];