function hi() {
  console.log("Hello World!");
}

const fs = require("fs");
const fsp = fs.promises;
module.exports = [{
  command: ["setprefix"],
  operate: async ({
    reply: _0x33c083,
    args: _0xf80e76,
    prefix: _0x2aeeff,
    command: _0xad0a13,
    db: _0x375de1,
    isCreator: _0x372c1e,
    mess: _0x2e1fc4
  }) => {
    if (!_0x372c1e) {
      return _0x33c083(_0x2e1fc4.owner);
    }
    if (_0xf80e76.length < 1) {
      return _0x33c083("Example: " + (_0x2aeeff + _0xad0a13) + " !\n\n- This will change the bot prefix to *!*");
    }
    const _0x341a2c = _0xf80e76[0];
    if (!_0x341a2c || _0x341a2c.length > 3) {
      return _0x33c083("⚠️ Prefix should be 1-3 characters long.");
    }
    _0x375de1.data.settings.prefix = _0x341a2c;
    _0x33c083("✅ Prefix changed to *" + _0x341a2c + "* successfully.");
    if (global.dbToken) {
      await global.writeDB();
    }
  }
}];