const fetch = require('node-fetch'); 
const axios = require('axios');

module.exports = [{
  command: ["nglsend"],
  tags: ["tools"],
  help: ["nglsend <ngl-link>|<message>"],
  operate: async ({
    Kango: _0x60dc07,
    m: _0x409431,
    reply: _0x11daec,
    text: _0x282cf1
  }) => {
    if (!_0x282cf1) {
      return _0x11daec("Please provide your NGL link and a message!\nExample: *.nglsend https://ngl.link/yourusername|Hello there!*");
    }

    try {
      const [_0x49e064, _0x59948a] = _0x282cf1.split("|").map(_0x44e557 => _0x44e557.trim());

      if (!_0x49e064 || !_0x59948a) {
        return _0x11daec("Invalid format! Please use the format:\n*.nglsend https://ngl.link/yourusername|Your message*");
      }

      const _0x3e55ed = `https://api.siputzx.my.id/api/tools/ngl?link=${encodeURIComponent(_0x49e064)}&text=${encodeURIComponent(_0x59948a)}`;
      const _0x36cb8e = await fetch(_0x3e55ed);
      if (!_0x36cb8e.ok) {
        throw new Error("API request failed with status " + _0x36cb8e.status);
      }

      const _0x56d785 = await _0x36cb8e.json();
      if (_0x56d785.status === true) {
        _0x11daec("✅ Successfully sent the message to NGL!\n\n*Message Sent:* " + _0x59948a);
      } else {
        _0x11daec("❌ Failed to send the message to NGL. Please try again later.");
      }

    } catch (_0xc86c4c) {
      console.error("Error sending NGL message:", _0xc86c4c);
      _0x11daec("An error occurred while sending your NGL message. Please try again later.");
    }
  }
}];
