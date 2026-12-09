const fetch = require('node-fetch'); 
const axios = require('axios');
const { handleMediaUpload } = require('../../../kango/catbox');

module.exports = [{
  command: ["teraboxdl", "tbxd"],
  operate: async ({ m, text, reply, prefix, command }) => {
    if (!text) {
      return reply(`*Usage: ${prefix}${command} [Terabox download link]*`);
    }

    try {
      const teraboxLink = text.trim();
      const apiUrl = `https://vapis.my.id/api/terabox?url=${encodeURIComponent(teraboxLink)}`;
      const response = await fetch(apiUrl);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: "Unable to parse error response" }));
        const errorMessage = `API request failed with status ${response.status}: ${errorData.message || response.statusText}`;
        return reply(errorMessage);
      }

      const data = await response.json();

      if (data.status && data.data && data.data.length > 0) {
        const file = data.data[0]; // Assuming only one file is returned
        reply(`Filename: ${file.filename}\nSize: ${file.size} bytes\nDownload URL: ${file.downloadUrl}`);
      } else {
        reply(data.message || "API request failed.  No download URL found.");
      }
    } catch (error) {
      console.error("Error getting Terabox download link:", error);
      reply("An error occurred while processing the Terabox link.");
    }
  }
}];
