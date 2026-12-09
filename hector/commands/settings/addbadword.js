function hi() {
  console.log("Hello World!");
}
hi();
const fs = require("fs");
const fsp = fs.promises;
module.exports = [{
  command: ["addbadword"],
  operate: async ({
    Kango: _0x151b8c,
    m: _0x5f0392,
    isCreator: _0xfd6f11,
    mess: _0xde214d,
    prefix: _0x278e2d,
    args: _0x3aac32,
    q: _0x54730d,
    bad: _0xd243dc,
    reply: _0xfa3b63
  }) => {
    if (!_0xfd6f11) {
      return _0xfa3b63(_0xde214d.owner);
    }
    if (_0x3aac32.length < 1) {
      return _0xfa3b63("Use " + _0x278e2d + "addbadword [harsh word].");
    }
    if (_0xd243dc.includes(_0x54730d)) {
      return _0xfa3b63("This word is already in the list!");
    }
    _0xd243dc.push(_0x54730d);
    try {
      await global.db.write();
      _0xfa3b63("Successfully added bad word!");
    } catch (_0x16c480) {
      console.error("Error writing to database:", _0x16c480);
      _0xfa3b63("An error occurred while adding the bad word.");
    }
  }
}];