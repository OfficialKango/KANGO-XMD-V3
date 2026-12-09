const { acr } = require('../../../kango/shazam');
const fetch = require('node-fetch');
const axios = require('axios');
const fs = require('fs');
const moment = require('moment-timezone');
const yts = require('yt-search');

module.exports = [{
  command: ["dictionary"],
  operate: async ({
    Kango: _0x52ad33,
    m: _0x236b21,
    reply: _0x4f3082,
    text: _0x1c5889
  }) => {
    if (!_0x1c5889) {
      return _0x4f3082("Ready to rumble with words? 💪📖  What word is puzzling you? 🤔 Let's conquer the dictionary! 📚⚔️ Tell me your word and let's see what we find! 🤩.");
    }
    try {
      const _0x498ddf = await fetch("https://api.dictionaryapi.dev/api/v2/entries/en/" + _0x1c5889);
      const _0x2e1bad = await _0x498ddf.json();
      if (!_0x2e1bad.length) {
        throw new Error();
      }
      const _0xc470c7 = _0x2e1bad[0].meanings[0].definitions.map((_0xe44f19, _0x8e13ba) => "*Definition " + (_0x8e13ba + 1) + ":* " + _0xe44f19.definition).join("\n\n");
      _0x52ad33.sendMessage(_0x236b21.chat, {
        text: "📖 *Definitions for:* " + _0x1c5889 + "\n\n" + _0xc470c7
      }, {
        quoted: _0x236b21
      });
    } catch (_0x1af231) {
      _0x4f3082("❌ No definition found for *" + _0x1c5889 + "*");
    }
  }
}];