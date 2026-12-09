const { fetchFacebookData } = require('../../../kango/media');

module.exports = [{
  command: ["fb", "facebook"],
  operate: async ({
    m: _0x152311,
    text: _0x4c920f,
    Kango: _0x27929e,
    reply: _0x3291fc,
    fetchJson // Assuming fetchJson is available in the context
  }) => {
    // React with download emoji when command is received
    await _0x27929e.sendMessage(_0x152311.chat, {
      react: {
        text: "⌛",
        key: _0x152311.key
      }
    });

    if (!_0x4c920f) {
      await _0x27929e.sendMessage(_0x152311.chat, {
        react: {
          text: "❌",
          key: _0x152311.key
        }
      });
      return _0x3291fc("*Please provide a Facebook video url!*");
    }
    try {
      var _0x1c570a = await fetchFacebookData(_0x4c920f);
      if (!_0x1c570a || !_0x1c570a.data || !_0x1c570a.data.high) {
        await _0x27929e.sendMessage(_0x152311.chat, {
          react: {
            text: "❌",
            key: _0x152311.key
          }
        });
        return _0x3291fc("*Failed to fetch Facebook video data.*");
      }
      var _0x27ca33 = _0x1c570a.data.high;
      await _0x27929e.sendMessage(_0x152311.chat, {
        video: {
          url: _0x27ca33,
          caption: global.botname
        }
      }, {
        quoted: _0x152311
      });

      // React with success emoji
      await _0x27929e.sendMessage(_0x152311.chat, {
        react: {
          text: "✅",
          key: _0x152311.key
        }
      });

    } catch (_0x53bd40) {
      console.error("facebook command failed:", _0x53bd40);
      await _0x27929e.sendMessage(_0x152311.chat, {
        react: {
          text: "❌",
          key: _0x152311.key
        }
      });
      _0x3291fc("Error fetching video: " + _0x53bd40.message);
    }
  }
}];
