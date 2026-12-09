function hi() {
  console.log("Hello World!");
}

const fs = require("fs");
const fsp = fs.promises;
module.exports = [{
  command: ["autoreactstatus", "autostatusreact"],
  operate: async ({
    Kango: _0x3391f7,
    m: _0x4047cb,
    reply: _0x5b1e04,
    args: _0x430bda,
    prefix: _0x3965a4,
    command: _0x5eb21e,
    isCreator: _0x5bcc03,
    mess: _0xe19196,
    db: _0xa0062b,
    botNumber: _0x20d9cd
  }) => {
    if (!_0x5bcc03) {
      return _0x5b1e04(_0xe19196.owner);
    }
    if (_0x430bda.length < 1) {
      return _0x5b1e04("Example: " + (_0x3965a4 + _0x5eb21e) + " on/off");
    }
    const _0x447b22 = ["on", "off"];
    const _0x493954 = _0x430bda[0].toLowerCase();
    if (!_0x447b22.includes(_0x493954)) {
      return _0x5b1e04("Invalid option");
    }
    _0xa0062b.data.settings.autoreactstatus = _0x493954 === "on";
    if (global.dbToken) {
      await global.writeDB();
    }
    _0x5b1e04("Auto status reaction " + (_0x493954 === "on" ? "enabled" : "disabled") + " successfully.");
  }
}];