const { getIdentityDisplay } = require('../../../kango/isAdmin');
function hi() {
  console.log("Hello World!");
}

const fs = require("fs");
const fsp = fs.promises;
module.exports = [{
  command: ["addsudo", "addowner"],
  operate: async ({
    m: _0x59ae94,
    Kango,
    args: _0x40e56e,
    isCreator: _0x40f3f7,
    reply: _0x5dc7f4
  }) => {
    if (!_0x40f3f7) {
      return _0x5dc7f4(mess.owner);
    }
    if (_0x59ae94.chat.endsWith("@g.us") && (!_0x59ae94.mentionedJid || !_0x59ae94.mentionedJid[0]) && (!_0x59ae94.quoted || !_0x59ae94.quoted.sender)) {
      return _0x5dc7f4("Reply to or tag a person!");
    }
    const _0x534265 = _0x59ae94.mentionedJid && _0x59ae94.mentionedJid[0] || _0x59ae94.quoted && _0x59ae94.quoted.sender || _0x59ae94.chat;
    if (!_0x534265) {
      return _0x5dc7f4("Mention a user or reply to their message to add them to the sudo list.");
    }
    const _0x5ea062 = global.db.data.sudo;
    if (!_0x5ea062.includes(_0x534265)) {
      _0x5ea062.push(_0x534265);
      if (global.dbToken) {
        await global.writeDB();
      }
      const identity = await getIdentityDisplay(Kango, _0x534265);
      await Kango.sendMessage(_0x59ae94.chat, { text: `${identity.label} added to the sudo list and can use bot functions in private mode.`, mentions: identity.mentionJid ? [identity.mentionJid] : [] });
    } else {
      const identity = await getIdentityDisplay(Kango, _0x534265);
      await Kango.sendMessage(_0x59ae94.chat, { text: `${identity.label} is already a sudo user.`, mentions: identity.mentionJid ? [identity.mentionJid] : [] });
    }
  }
}];