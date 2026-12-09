const { getIdentityDisplay } = require('../../../kango/isAdmin');
function hi() {
  console.log("Hello World!");
}

const fs = require("fs");
const fsp = fs.promises;
module.exports = [{
  command: ["addignorelist", "ban", "banchat"],
  operate: async ({
    m: _0x5a24a4,
    Kango,
    args: _0x40be0a,
    isCreator: _0x286ae9,
    loadBlacklist: _0xe54639,
    mess: _0x8eee8,
    reply: _0x3f6af2
  }) => {
    if (!_0x286ae9) {
      return _0x3f6af2(_0x8eee8.owner);
    }
    let _0x48a650 = _0x5a24a4.mentionedJid && _0x5a24a4.mentionedJid[0];
    let _0x1b0f95 = _0x5a24a4.quoted && _0x5a24a4.quoted.sender;
    let _0x341448 = _0x48a650 || _0x1b0f95 || _0x5a24a4.chat;
    if (!_0x341448) {
      return _0x3f6af2("Mention a user, reply to their message, or provide a phone number to ignore.");
    }
    let _0x3d0920 = _0xe54639();
    if (!_0x3d0920.blacklisted_numbers.includes(_0x341448)) {
      _0x3d0920.blacklisted_numbers.push(_0x341448);
      if (global.dbToken) {
        await global.writeDB();
      }
      const identity = await getIdentityDisplay(Kango, _0x341448);
      await Kango.sendMessage(_0x5a24a4.chat, { text: `${identity.label} added to the ignore list.`, mentions: identity.mentionJid ? [identity.mentionJid] : [] });
    } else {
      const identity = await getIdentityDisplay(Kango, _0x341448);
      await Kango.sendMessage(_0x5a24a4.chat, { text: `${identity.label} is already ignored.`, mentions: identity.mentionJid ? [identity.mentionJid] : [] });
    }
  }
}];