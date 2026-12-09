const fetch = require('node-fetch'); 
const axios = require('axios');
const { handleMediaUpload } = require('../../../kango/catbox');

module.exports = [{
  command: ['tourl', 'url'],
  operate: async ({ m, Kango, reply }) => {
    const quoted = m.quoted || m.msg?.quoted;
    const mime = quoted?.mimetype || quoted?.msg?.mimetype;

    if (!quoted || !mime) {
      return reply('*Please reply to a media message!*');
    }

    try {
      const mediaUrl = await handleMediaUpload(quoted, Kango, mime);
      reply(`*Uploaded successfully:*\n${mediaUrl}`);
    } catch (error) {
      console.error(error);
      reply('*An error occurred while uploading the media.*');
    }
  }
}];
