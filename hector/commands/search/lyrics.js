const { acr } = require('../../../kango/shazam');
const fetch = require('node-fetch');
const axios = require('axios');
const fs = require('fs');
const moment = require('moment-timezone');
const yts = require('yt-search');

module.exports = [{
  command: ["lyrics"],
  operate: async ({
    m: _0x43c434,
    text: _0xd760ca,
    Kango: _0xa8cd1,
    reply: _0x353bbc
  }) => {
    if (!_0xd760ca) {
      return _0x353bbc("Provide a song name.");
    }
    try {
      const _0x5aa356 = "https://xploader-api.vercel.app/lyrics?query=" + encodeURIComponent(_0xd760ca);
      const _0x87b88 = await fetch(_0x5aa356);
      const _0x149136 = await _0x87b88.json();
      if (!_0x149136.length || !_0x149136[0].song || !_0x149136[0].artist || !_0x149136[0].lyrics) {
        throw new Error();
      }
      _0xa8cd1.sendMessage(_0x43c434.chat, {
        text: "🎵 *Lyrics for:* " + _0x149136[0].song + " - " + _0x149136[0].artist + "\n\n" + _0x149136[0].lyrics
      }, {
        quoted: _0x43c434
      });
    } catch (_0x2077ed) {
      console.error("❌ Unable to fetch lyrics:", _0x2077ed);
      _0x353bbc("❌ Unable to fetch lyrics.");
    }
  }
}];