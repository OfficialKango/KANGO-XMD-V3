const fetch = require('node-fetch'); 
const axios = require('axios');

module.exports = [{
  command: ["iplookup", "ip"],
  tags: ["tools"],
  help: ["iplookup [IP address]"],
  operate: async ({ m, reply, args, Kango }) => {
    const ip = args[0];
    if (!ip) {
      return reply(`🌐 Usage: iplookup [IP address]\nExample: iplookup 102.176.94.246\n\n*𝙋𝙤𝙬𝙚𝙧𝙚𝙙 𝘽𝙮 𝙃𝙚𝙘𝙩𝙤𝙧*`);
    }

    try {
      await Kango.sendMessage(m.chat, {
        react: { text: "⏳", key: m.key }
      });

      const response = await fetch(`https://ipwhois.app/json/${ip}`);
      const data = await response.json();

      if (data.success === false || !data.ip) {
        await Kango.sendMessage(m.chat, {
          react: { text: "❌", key: m.key }
        });
        return reply("❌ Could not retrieve IP details.\n\n*𝙋𝙤𝙬𝙚𝙧𝙚𝙙 𝘽𝙮 𝙃𝙚𝙘𝙩𝙤𝙧*");
      }

      const safe = (val) => val || "N/A";

      await Kango.sendMessage(m.chat, {
        react: { text: "✅", key: m.key }
      });

      reply(
        `🌍 *IP Lookup Result*\n\n` +
        `*IP Address:* ${safe(data.ip)}\n` +
        `*Hostname:* ${safe(data.hostname)}\n` +
        `*City:* ${safe(data.city)}, ${safe(data.region)}\n` +
        `*Country:* ${safe(data.country)} (${safe(data.country_code)})\n` +
        `*Continent:* ${safe(data.continent)}\n` +
        `*Coordinates:* ${safe(data.latitude)}, ${safe(data.longitude)}\n` +
        `*Timezone:* ${safe(data.timezone)} (${safe(data.timezone_gmt)})\n` +
        `*Current Time:* ${safe(data.current_time)}\n` +
        `*Currency:* ${safe(data.currency_name)} (${safe(data.currency)})\n` +
        `*Calling Code:* +${safe(data.country_phone)}\n` +
        `*Languages:* ${safe(data.languages)}\n` +
        `*ISP:* ${safe(data.isp)}\n` +
        `*Organization:* ${safe(data.org)}\n` +
        `*Connection Type:* ${safe(data.connection_type)}\n\n` +
        `*𝙋𝙤𝙬𝙚𝙧𝙚𝙙 𝘽𝙮 𝙃𝙚𝙘𝙩𝙤𝙧*`
      );
    } catch (err) {
      await Kango.sendMessage(m.chat, {
        react: { text: "❌", key: m.key }
      });
      reply("❌ Lookup failed. Please try again later.\n\n*𝙋𝙤𝙬𝙚𝙧𝙚𝙙 𝘽𝙮 𝙃𝙚𝙘𝙩𝙤𝙧*");
    }
  }
}];
