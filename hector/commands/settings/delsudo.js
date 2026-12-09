const { getIdentityDisplay } = require('../../../kango/isAdmin');
function hi() {
  console.log("Hello World!");
}

const fs = require("fs");
const fsp = fs.promises;
module.exports = [{
  command: ["delsudo"],
  operate: async ({
    m: _0x118705,
    Kango,
    args: _0x3f2fc7,
    isCreator: _0x202b71,
    reply: _0x556a7d
  }) => {
    if (!_0x202b71) {
      return _0x556a7d(mess.owner);
    }
    if (_0x118705.chat.endsWith("@g.us") && (!_0x118705.mentionedJid || !_0x118705.mentionedJid[0]) && (!_0x118705.quoted || !_0x118705.quoted.sender)) {
      return _0x556a7d("Reply to or tag a person!");
    }
    const _0x188c79 = _0x118705.mentionedJid && _0x118705.mentionedJid[0] || _0x118705.quoted && _0x118705.quoted.sender || _0x118705.chat;
    if (!_0x188c79) {
      return _0x556a7d("Mention a user or reply to their message to remove them from the sudo list.");
    }
    const _0x73e995 = global.db.data.sudo;
    const _0x2639ab = _0x73e995.indexOf(_0x188c79);
    if (_0x2639ab !== -1) {
      _0x73e995.splice(_0x2639ab, 1);
      if (global.dbToken) {
        await global.writeDB();
      }
      const identity = await getIdentityDisplay(Kango, _0x188c79);
      await Kango.sendMessage(_0x118705.chat, { text: `${identity.label} removed from the sudo list.`, mentions: identity.mentionJid ? [identity.mentionJid] : [] });
    } else {
      const identity = await getIdentityDisplay(Kango, _0x188c79);
      await Kango.sendMessage(_0x118705.chat, { text: `${identity.label} is not in the sudo list.`, mentions: identity.mentionJid ? [identity.mentionJid] : [] });
    }
  }
}];