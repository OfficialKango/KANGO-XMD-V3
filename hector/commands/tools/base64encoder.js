const fetch = require('node-fetch');

module.exports = [{
  command: ["base64encoder", "encode"],
  operate: async ({ m, text, reply, prefix, command }) => {
    if (!text) {
      return reply(`*Usage: ${prefix}${command} [text to encode]*`);
    }

    try {
      const textToEncode = text.trim();
      const apiUrl = `https://api.siputzx.my.id/api/tools/text2base64?text=${encodeURIComponent(textToEncode)}`;
      const response = await fetch(apiUrl);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: "Unable to parse error response" }));
        return reply(`API request failed with status ${response.status}: ${errorData.message || response.statusText}`);
      }

      const data = await response.json();

      if (data.status) {
        reply(`Base64 encoded text: \`${data.data.base64}\``);
      } else {
        reply(data.message || "API request failed.");
      }
    } catch (error) {
      console.error("Error encoding text:", error);
      reply("An error occurred while encoding the text.");
    }
  }
}];
