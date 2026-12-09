const os = require('os');
const fs = require('fs');
const fetch = require('node-fetch');
const axios = require('axios');
const moment = require('moment-timezone');
const { formatSize, checkBandwidth, runtime } = require('../../../kango/myfunc');
const checkDiskSpace = require('check-disk-space').default;
const performance = require('perf_hooks').performance;
const botImage = fs.readFileSync("./media/images/kango5.jpg");

module.exports = [{
  command: ["script"],
  operate: async ({ m, Kango, reply }) => {
    try {
      const repoUrl = "https://github.com/OfficialKango/KANGO-XMD-LITE";
      const zipUrl = `${repoUrl}/archive/refs/heads/main.zip`;

      // Fetch repo details to get avatar
      const { data: repo } = await axios.get("https://api.github.com/repos/OfficialKango/KANGO-XMD-LITE");
      const { data: avatarBuffer } = await axios.get(repo.owner.avatar_url, {
        responseType: "arraybuffer"
      });

      const caption =
        `*KANGO-XMD Repository*\n\n` +
        `🔗 *Repository URL*: ${repoUrl}\n` +
        `📂 *Branch*: main\n` +
        `📦 *File*: KANGO-XMD-main.zip\n\n` +
        `The ZIP file contains the full repository content.\n\n` +
        `Sending the file shortly...`;

      // Send preview message with thumbnail
      await Kango.sendMessage(m.chat, {
        text: caption,
        contextInfo: {
          externalAdReply: {
            title: "KANGO-XMD GitHub Repo",
            body: "Download the source code here",
            mediaType: 1,
            thumbnail: Buffer.from(avatarBuffer),
            sourceUrl: repoUrl
          }
        }
      }, { quoted: m });

      // Download the ZIP file
      const { data: zipBuffer } = await axios.get(zipUrl, { responseType: "arraybuffer" });

      // Send the ZIP file
      await Kango.sendMessage(m.chat, {
        document: zipBuffer,
        fileName: "KANGO-XMD-LITE-main.zip",
        mimetype: "application/zip"
      }, { quoted: m });

    } catch (err) {
      console.error("Script command error:", err);
      reply("❌ *Failed to fetch or send the repository ZIP.*");
    }
  }
}];