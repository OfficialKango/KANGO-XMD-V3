function hi() {
  console.log("Hello World!");
}

const fs = require("fs");
const fsp = fs.promises;
module.exports = [{
  command: ["deletebadword"],
  operate: async ({
    Kango: _0x43930b,
    m: _0x3657e6,
    isCreator: _0x3582bd,
    mess: _0x11256a,
    prefix: _0x39a824,
    args: _0x1c85d6,
    q: _0x3a8160,
    bad: _0x18a480,
    reply: _0xd238a4
  }) => {
    if (!_0x3582bd) {
      return _0xd238a4(_0x11256a.owner);
    }
    if (_0x1c85d6.length < 1) {
      return _0xd238a4("Use " + _0x39a824 + "deletebadword [harsh word].");
    }
    const _0x701cc4 = _0x18a480.indexOf(_0x3a8160);
    if (_0x701cc4 === -1) {
      return _0xd238a4("This word is not in the list!");
    }
    _0x18a480.splice(_0x701cc4, 1);
    try {
      await global.db.write();
      _0xd238a4("Successfully deleted bad word!");
    } catch (_0x241fc5) {
      console.error("Error writing to database:", _0x241fc5);
      _0xd238a4("An error occurred while deleting the bad word.");
    }
  }
}];