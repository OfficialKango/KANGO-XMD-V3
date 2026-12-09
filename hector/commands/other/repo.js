const os = require('os');
const fs = require('fs');
const fetch = require('node-fetch');
const axios = require('axios');
const moment = require('moment-timezone');
const { formatSize, checkBandwidth, runtime } = require('../../../kango/myfunc');
const checkDiskSpace = require('check-disk-space').default;
const performance = require('perf_hooks').performance;
const botImage = fs.readFileSync("./media/images/kango5.jpg");
const { getIdentityDisplay } = require('../../../kango/isAdmin');

module.exports = [{
  command: ["repo", "repository"],
  operate: async ({
    m: _0x40a183,
    Kango: _0xdd323,
    reply: _0x2e05a5
  }) => {
    try {
      // Fetch repo data from GitHub
      const { data: repo } = await axios.get("https://api.github.com/repos/OfficialKango/KANGO-XMD-LITE");

      // Fetch the repo owner's avatar image
      const { data: avatarBuffer } = await axios.get(repo.owner.avatar_url, {
        responseType: "arraybuffer"
      });

      const identity = await getIdentityDisplay(_0xdd323, _0x40a183.sender);
      const caption =
        `*🌹 KANGO-XMD Repository*\n\n` +
        `🔗 *URL:* ${repo.html_url}\n` +
        `📝 *Description:* ${repo.description || "No description"}\n` +
        `🌟 *Stars:* ${repo.stargazers_count}\n` +
        `🔀 *Forks:* ${repo.forks_count}\n` +
        `📅 *Last Updated:* ${new Date(repo.updated_at).toLocaleString()}\n\n` +
        `👨‍💻 *Developer:* ${repo.owner.login}\n` +
        `✨ *Tip:* Fork it, star it, and deploy your version!\n\n` +
        `@${identity.label} don’t forget to star the repo!`;

      await _0xdd323.sendMessage(_0x40a183.chat, {
        text: caption.trim(),
        contextInfo: {
          mentionedJid: identity.mentionJid ? [identity.mentionJid] : [],
          externalAdReply: {
            title: "KANGO-XMD REPO",
            mediaType: 1,
            thumbnail: Buffer.from(avatarBuffer),
            sourceUrl: repo.html_url
          }
        }
      }, {
        quoted: _0x40a183
      });
    } catch (err) {
      console.error("Repo fetch error:", err);
      _0x2e05a5("❌ *Error fetching repository details.*");
    }
  }
}];