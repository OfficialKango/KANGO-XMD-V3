const { acr } = require('../../../kango/shazam');
const fetch = require('node-fetch');
const axios = require('axios');
const fs = require('fs');
const moment = require('moment-timezone');
const yts = require('yt-search');

module.exports = [{
  command: ["dictionary2"],
  operate: async ({
    m: _0x3bef50,
    text: _0x558d73,
    Kango: _0x27bb39,
    reply: _0x32ec02
  }) => {
    if (!_0x558d73) {
      return _0x32ec02("Hey there, word wizard! ✨ What word are you curious about today? 🤔 Let's dive into the dictionary! 📚📖  Tell me your word and let's have some fun! 🥳?");
    }
    try {
      const {
        data: _0x533b21
      } = await axios.get("http://api.urbandictionary.com/v0/define?term=" + _0x558d73);
      if (!_0x533b21.list.length) {
        throw new Error();
      }
      const _0x1eb6d6 = _0x533b21.list[0].definition.replace(/|/g, "");
      const _0x2e866c = _0x533b21.list[0].example.replace(/|/g, "");
      _0x27bb39.sendMessage(_0x3bef50.chat, {
        text: "📖 *Urban Definition of:* " + _0x558d73 + "\n\n*Definition:* " + _0x1eb6d6 + "\n\n*Example:* " + _0x2e866c
      }, {
        quoted: _0x3bef50
      });
    } catch (_0x357401) {
      _0x32ec02("❌ No definition found for *" + _0x558d73 + "*");
    }
  }
}];