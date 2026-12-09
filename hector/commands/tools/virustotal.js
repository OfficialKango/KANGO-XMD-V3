const fetch = require('node-fetch'); 
const axios = require('axios');

module.exports = [{
  command: ["virustotal", "vt"],
  tags: ["tools"],
  help: ["virustotal [url]"],
  operate: async ({ m, reply, args, Kango }) => {
    const url = args[0];
    if (!url) {
      return reply(`⏳ Usage: virustotal [url]\nExample: virustotal https://example.com\n\n*🚀𝙋𝙤𝙬𝙚𝙧𝙚𝙙 𝘽𝙮 𝙃𝙚𝙘𝙩𝙤𝙧🚀*`);
    }

    const apiKey = "89a4067f5e3053161115c9017225aac756fb25cf1528ba6d8e7ae968143ed6ce";

    try {
      await Kango.sendMessage(m.chat, {
        react: { text: "⏳", key: m.key }
      });

      await fetch("https://www.virustotal.com/vtapi/v2/url/scan", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: `apikey=${apiKey}&url=${encodeURIComponent(url)}`
      });

      const maxAttempts = 5;
      const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
      let data, attempt = 0;

      while (attempt < maxAttempts) {
        await delay(4000);
        const res = await fetch(`https://www.virustotal.com/vtapi/v2/url/report?apikey=${apiKey}&resource=${encodeURIComponent(url)}`);
        data = await res.json();

        if (data.response_code === 1 && data.positives !== undefined) break;
        attempt++;
      }

      if (!data || data.response_code !== 1) {
        await Kango.sendMessage(m.chat, {
          react: { text: "❌", key: m.key }
        });
        return reply("❌ Scan result not ready or failed to retrieve.\n\n*🔮𝙋𝙤𝙬𝙚𝙧𝙚𝙙 𝘽𝙮 𝙃𝙚𝙘𝙩𝙤𝙧*");
      }

      const positives = data.positives ?? 0;
      const total = data.total ?? "N/A";

      const statusText = positives > 0
        ? `⚠️ *DANGEROUS* (${positives}/${total} scanners detected threats)`
        : `✅ *SAFE* (${positives}/${total} threats detected)`;

      let threatDetails = "";
      if (positives > 0 && data.scans) {
        const detected = Object.entries(data.scans)
          .filter(([_, res]) => res.detected && res.result)
          .map(([engine, res]) => `• ${engine}: ${res.result}`);
        if (detected.length) {
          threatDetails = `\n\n*Detected Threats:*\n${detected.join("\n")}`;
        }
      }

      await Kango.sendMessage(m.chat, {
        react: { text: positives > 0 ? "⚠️" : "✅", key: m.key }
      });

      reply(
        `🚀 *VirusTotal Scan*\n\n` +
        `*URL:* ${url}\n` +
        `*Status:* ${statusText}${threatDetails}\n\n` +
        `*𝙋𝙤𝙬𝙚𝙧𝙚𝙙 𝘽𝙮 𝙃𝙚𝙘𝙩𝙤𝙧*`
      );

    } catch (err) {
      console.error(err);
      await Kango.sendMessage(m.chat, {
        react: { text: "❌", key: m.key }
      });
      reply("❌ Scan failed. Please try again later.\n\n*𝙋𝙤𝙬𝙚𝙧𝙚𝙙 𝘽𝙮 𝙃𝙚𝙘𝙩𝙤𝙧*");
    }
  }
}];
