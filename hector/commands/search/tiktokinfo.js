const { acr } = require('../../../kango/shazam');
const fetch = require('node-fetch');
const axios = require('axios');
const fs = require('fs');
const moment = require('moment-timezone');
const yts = require('yt-search');

module.exports = [{
  command: ["tiktokinfo", "tiktokstalk", "ttstalk"],
  desc: "Fetch TikTok user profile details.",
  category: "search",
  react: "📱",
  filename: __filename,
  operate: async ({
    m: _0x4381e7,
    args: _0x377205,
    fetchJson: _0x15d24e,
    Kango: _0x2bb4b0,
    reply: _0x49759b
  }) => {
    if (!_0x377205[0]) {
      await _0x2bb4b0.sendMessage(_0x4381e7.chat, {
        react: {
          text: "❌",
          key: _0x4381e7.key
        }
      });
      return _0x49759b("❎ Please provide a TikTok username.\n\n*Example:* .tiktokinfo mrbeast");
    }

    try {
      await _0x2bb4b0.sendMessage(_0x4381e7.chat, {
        react: {
          text: "⏳",
          key: _0x4381e7.key
        }
      });

      const _0x4e1b4d = `https://api.siputzx.my.id/api/stalk/tiktok?username=${encodeURIComponent(_0x377205[0])}`;
      const _0x2b9f31 = await _0x15d24e(_0x4e1b4d);

      if (!_0x2b9f31.status) {
        await _0x2bb4b0.sendMessage(_0x4381e7.chat, {
          react: {
            text: "❌",
            key: _0x4381e7.key
          }
        });
        return _0x49759b("❌ User not found. Please check the username and try again.");
      }

      const _0x2ea997 = _0x2b9f31.data.user;
      const _0x1c184e = _0x2b9f31.data.stats;

      const _0x5c39a5 = `🎭 *TikTok Profile Stalker* 🎭

👤 *Username:* @${_0x2ea997.uniqueId}
📛 *Nickname:* ${_0x2ea997.nickname}
✅ *Verified:* ${_0x2ea997.verified ? "Yes ✅" : "No ❌"}
📍 *Region:* ${_0x2ea997.region}
📝 *Bio:* ${_0x2ea997.signature || "No bio available."}
🔗 *Bio Link:* ${_0x2ea997.bioLink?.link || "No link available."}

📊 *Statistics:*
👥 *Followers:* ${_0x1c184e.followerCount.toLocaleString()}
👤 *Following:* ${_0x1c184e.followingCount.toLocaleString()}
❤️ *Likes:* ${_0x1c184e.heartCount.toLocaleString()}
🎥 *Videos:* ${_0x1c184e.videoCount.toLocaleString()}

📅 *Account Created:* ${new Date(_0x2ea997.createTime * 1000).toLocaleDateString()}
🔒 *Private Account:* ${_0x2ea997.privateAccount ? "Yes 🔒" : "No 🌍"}

🔗 *Profile URL:* https://www.tiktok.com/@${_0x2ea997.uniqueId}
`;

      await _0x2bb4b0.sendMessage(_0x4381e7.chat, {
        image: { url: _0x2ea997.avatarLarger },
        caption: _0x5c39a5
      }, {
        quoted: _0x4381e7
      });

      await _0x2bb4b0.sendMessage(_0x4381e7.chat, {
        react: {
          text: "✅",
          key: _0x4381e7.key
        }
      });

    } catch (_0x3f85cc) {
      console.error("❌ TikTok stalk error:", _0x3f85cc);
      await _0x2bb4b0.sendMessage(_0x4381e7.chat, {
        react: {
          text: "❌",
          key: _0x4381e7.key
        }
      });
      _0x49759b("⚠️ An error occurred while fetching TikTok profile data.");
    }
  }
}];