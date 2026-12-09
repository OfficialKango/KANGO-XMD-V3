const fetch = require('node-fetch'); 
const axios = require('axios');

module.exports = [{
  command: ["channelinfo"],
  tags: ["tools"],
  help: ["wastalk"],
  operate: async ({ Kango, m, text, reply, command, prefix }) => {
    // React with a loading emoji to indicate the fetching process
    await Kango.sendMessage(m.chat, {
      react: { text: "🪀", key: m.key }
    });

    // Extract URL from text, quoted message, or mentioned user
    let url = text || (m.quoted ? m.quoted.text : "").trim();

    if (!url || !url.includes("whatsapp.com/channel/")) {
      await Kango.sendMessage(m.chat, {
        react: { text: "❌", key: m.key }
      });
      return reply(
        `*Please provide a valid WhatsApp Channel URL.*\n\n` +
        `*Example:* ${prefix + command} https://whatsapp.com/channel/0029Va8YUl50bIdtVMYnYd0E`
      );
    }

    try {
      // Fetch channel info from external API
      const res = await axios.get(`https://apis-keith.vercel.app/stalker/wachannel?url=${encodeURIComponent(url)}`);
      const data = res.data;

      // If no valid data is returned
      if (!data.status) {
        return reply("❌ Failed to fetch channel data. Please try again later.");
      }

      const result = data.result;

      // Construct the caption with channel details
      const caption = `🔍 *WhatsApp Channel Info*\n\n` +
                      `*📛 Title:* ${result.title}\n` +
                      `*🧑‍🤝‍🧑 Followers:* ${result.followers}\n\n` +
                      `*📝 Description:*\n${result.description}`;

      // Send the channel info message
      await Kango.sendMessage(m.chat, {
        image: { url: result.img },
        caption,
        contextInfo: {
          mentionedJid: [m.sender]
        }
      }, { quoted: m });

      // React with a checkmark to indicate success
      await Kango.sendMessage(m.chat, {
        react: { text: "✅", key: m.key }
      });
    } catch (err) {
      console.error("WAStalk Error:", err);
      await Kango.sendMessage(m.chat, {
        react: { text: "❌", key: m.key }
      });
      reply("❌ Something went wrong while fetching the channel info. Please try again later.");
    }
  }
}];
