function hi() {
  console.log("Hello World!");
}

const fs = require("fs");
const fsp = fs.promises;
module.exports = [{
  command: ["antiedit"],
  operate: async ({
    Kango: _0x1653bd,
    m: _0x3b5484,
    reply: _0x4b983c,
    args: _0x262f01,
    prefix: _0x2f06b0,
    command: _0x2bdc1d,
    isCreator: _0x5c4809,
    mess: _0x3bd4ee,
    db: _0x241046,
    botNumber: _0x12ff42
  }) => {
    if (!_0x5c4809) {
      return _0x4b983c(_0x3bd4ee.owner);
    }
    if (_0x262f01.length < 1) {
      return _0x4b983c("Example: " + (_0x2f06b0 + _0x2bdc1d) + " private/chat/off\n\n private - sends edited messages to message yourself\nchat - sends to current chat\noff - disables antiedit");
    }
    const _0x3624c0 = ["private", "chat", "off"];
    const _0x464ca8 = _0x262f01[0].toLowerCase();
    if (!_0x3624c0.includes(_0x464ca8)) {
      return _0x4b983c("Invalid option. Use: private, chat, or off");
    }
    _0x241046.data.settings.antiedit = _0x464ca8;
    if (global.dbToken) {
      await global.writeDB();
    }
    _0x4b983c("Anti-edit mode set to: *" + _0x464ca8 + "*");
  }
}];