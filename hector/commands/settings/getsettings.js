function hi() {
  console.log("Hello World!");
}

const fs = require("fs");
const fsp = fs.promises;
module.exports = [{
  command: ["getsettings"],
  operate: async ({
    reply: _0x38c780,
    db: _0x36a32f
  }) => {
    const _0x5bec65 = _0x36a32f.data.settings;
    let _0x559e48 = "⚙️ *Current Bot Settings:*\n\n";
    for (const [_0x55c2b4, _0x3b0c72] of Object.entries(_0x5bec65)) {
      _0x559e48 += "❄️ *" + _0x55c2b4 + "*: " + (typeof _0x3b0c72 === "boolean" ? _0x3b0c72 ? "ON" : "OFF" : _0x3b0c72) + "\n";
    }
    _0x38c780(_0x559e48);
  }
}];