function hi() {
  console.log("Hello World!");
}

const fs = require("fs");
const fsp = fs.promises;
module.exports = [{
  command: ["resetsetting"],
  operate: async ({
    reply: _0x4ae94d,
    args: _0x1b8bf7,
    prefix: _0x19ca85,
    command: _0x2861fe,
    db: _0x2cb077,
    isCreator: _0x361155
  }) => {
    if (!_0x361155) {
      return _0x4ae94d("Only the owner can reset settings.");
    }
    if (_0x1b8bf7.length < 1) {
      return _0x4ae94d("Example: " + (_0x19ca85 + _0x2861fe) + " <setting/all>\n\n- Use *all* to reset all settings.\n- Use a specific setting name to reset only that.");
    }
    const _0x54461f = _0x1b8bf7[0].toLowerCase();
    const _0x52f137 = {
      prefix: ".",
      mode: "public",
      autobio: false,
      anticall: false,
      autotype: false,
      autoread: false,
      welcome: false,
      antiedit: "private",
      menustyle: "3",
      autoreact: false,
      statusemoji: "🧡",
      autorecord: false,
      antidelete: "private",
      alwaysonline: true,
      autoviewstatus: true,
      autoreactstatus: false,
      autorecordtype: false
    };
    if (_0x54461f === "all") {
      _0x2cb077.data.settings = {
        ..._0x52f137
      };
      _0x4ae94d("✅ All settings have been reset to default.");
    } else if (_0x54461f in _0x52f137) {
      _0x2cb077.data.settings[_0x54461f] = _0x52f137[_0x54461f];
      _0x4ae94d("✅ *" + _0x54461f + "* has been reset to *" + _0x52f137[_0x54461f] + "*.");
    } else {
      _0x4ae94d("⚠️ Invalid setting name. Use *" + (_0x19ca85 + _0x2861fe) + " all* to reset everything or provide a valid setting name.");
    }
    if (global.dbToken) {
      await global.writeDB();
    }
  }
}];