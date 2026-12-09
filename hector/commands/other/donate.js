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
  command: ["donate"],
  tags: ["info"],
  help: ["support"],
  operate: async ({ Kango, m, reply }) => {
    await Kango.sendMessage(m.chat, {
      react: { text: "⏳", key: m.key }
    });

    const userName = m.pushName || "there";
    const userGreeting = `Hello Dear👋 *${userName}*,\nNo matter how much you send, it is very valuable to Us*`;

    const supportMessage = 
`╭━━━〔 *Support & Donations* 〕
┃ 💸 *Want to support us?*
┃ If you wish to donate...❤🧡💛
┃ ━━━━━━━━━━━━━━━━━━━
┃ 🇬🇭 *Owner:* *KANGO-XMD*
┃ 💰 *MTN-Momo:* 0257767765
┃ 💸 *Voda-Cash:* 0509977126
┃ 🪙 *Binance-ID:* 762761682
┃ 🪀 *WhatsApp:* 233509977126
╰━━━━━━━━━━━━━━━━━━━━⬣

${userGreeting}

❤️ *Thanks for buying me coffee ☕* 
💖 *Your generosity keeps us going!* 
🌟 *Every contribution makes a difference!* 
💪 *Your support helps improve and grow this bot!* 👾

💡 *If you have ideas or questions, feel free to reach out!* 💬`;

    await Kango.sendMessage(m.chat, { text: supportMessage }, { quoted: m });

    setTimeout(async () => {
      await Kango.sendMessage(m.chat, {
        text: "🚀 *We truly appreciate your support!* Your kindness fuels our passion! 🌍\n\n🎉 Stay tuned for exciting updates coming soon! 📲"
      }, { quoted: m });
    }, 3000);

    setTimeout(async () => {
      await Kango.sendMessage(m.chat, {
        text: "✨ *You're a star for supporting this project!* 🌟 If you'd like to help even more, share this bot with your friends! 🤗"
      }, { quoted: m });
    }, 6000);

    await Kango.sendMessage(m.chat, {
      react: { text: "✅", key: m.key }
    });
  }
}];