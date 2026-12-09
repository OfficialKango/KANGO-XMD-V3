const fetch = require('node-fetch');

module.exports = [{
  command: ["translate", "tr"],
  operate: async ({ m, text, reply, prefix, command }) => {
    if (!text) {
      return reply(`*Usage: ${prefix}${command} [language code] [text to translate]*`);
    }

    const args = text.trim().split(" ");
    if (args.length < 2) {
      return reply(`*Usage: ${prefix}${command} [language code] [text to translate]*`);
    }

    const targetLanguage = args[0].toLowerCase();
    const textToTranslate = args.slice(1).join(" ");

    try {
      const apiUrl = `https://api.popcat.xyz/translate?to=${targetLanguage}&text=${encodeURIComponent(textToTranslate)}`;
      const response = await fetch(apiUrl);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: "Unable to parse error response" }));
        const errorMessage = `API request failed with status ${response.status}: ${errorData.message || response.statusText}`;
        return reply(errorMessage);
      }

      const data = await response.json();

      if (data.translated) {
        reply(`Translation to ${targetLanguage}: ${data.translated}`);
      } else {
        reply(data.message || "API request failed. No translation found.");
      }
    } catch (error) {
      console.error("Error during translation:", error);
      reply("An error occurred during the translation process.");
    }
  }
}];
