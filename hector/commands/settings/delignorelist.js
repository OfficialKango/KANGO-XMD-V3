const { getIdentityDisplay } = require('../../../kango/isAdmin');
function hi() {
  console.log("Hello World!");
}

const fs = require("fs");
const fsp = fs.promises;
module.exports = [{
  command: ["delignorelist"],
  operate: async ({
    m: _0x431539,
    Kango,
    args: _0x32a6a0,
    isCreator: _0x2bf0e0,
    loadBlacklist: _0x22120c,
    mess: _0x5f1e60,
    reply: _0x52b302
  }) => {
    if (!_0x2bf0e0) {
      return _0x52b302(_0x5f1e60.owner);
    }
    let _0xcee88a = _0x431539.mentionedJid && _0x431539.mentionedJid[0];
    let _0x20fc6f = _0x431539.quoted && _0x431539.quoted.sender;
    let _0x450b8f = _0xcee88a || _0x20fc6f || _0x431539.chat;
    if (!_0x450b8f) {
      return _0x52b302("Mention a user, reply to their message, or provide a phone number to remove from the ignore list.");
    }
    let _0x13aee4 = _0x22120c();
    let _0x35b6dc = _0x13aee4.blacklisted_numbers.indexOf(_0x450b8f);
    if (_0x35b6dc !== -1) {
      _0x13aee4.blacklisted_numbers.splice(_0x35b6dc, 1);
      if (global.dbToken) {
        await global.writeDB();
      }
      const identity = await getIdentityDisplay(Kango, _0x450b8f);
      await Kango.sendMessage(_0x431539.chat, { text: `${identity.label} removed from the ignore list.`, mentions: identity.mentionJid ? [identity.mentionJid] : [] });
    } else {
      const identity = await getIdentityDisplay(Kango, _0x450b8f);
      await Kango.sendMessage(_0x431539.chat, { text: `${identity.label} is not in the ignore list.`, mentions: identity.mentionJid ? [identity.mentionJid] : [] });
    }
  }
}];