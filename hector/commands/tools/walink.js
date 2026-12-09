const fetch = require('node-fetch'); 
const axios = require('axios');
const { handleMediaUpload } = require('../../../kango/catbox');
const { resolvePNJid } = require('../../../kango/isAdmin');

module.exports = [{
  command: ["walink"],
  tags: ["tools"],
  help: ["walink"],
  operate: async ({ Kango, m, text, reply, command, prefix }) => {
    await Kango.sendMessage(m.chat, {
      react: { text: "⏳", key: m.key }
    });

    let target = '';
    if (text) {
      const digits = text.replace(/[^0-9]/g, '');
      if (!digits) return reply('*Please provide a valid phone number or quote/mention a user.*');
      target = digits + '@s.whatsapp.net';
    } else if (m.quoted) {
      target = m.quoted.sender;
    } else if (m.mentionedJid && m.mentionedJid[0]) {
      target = m.mentionedJid[0];
    } else {
      await Kango.sendMessage(m.chat, { react: { text: "❌", key: m.key } });
      return reply(
        '*Please provide a number, quote a user, or mention someone!*\n\n' +
        '*Examples:*\n' +
        '- ' + prefix + command + ' 233509977126\n' +
        '- Reply to a user message with: ' + prefix + command + '\n' +
        '- Mention a user like: ' + prefix + command + ' @someone'
      );
    }

    if (target.endsWith('@lid')) {
      target = await resolvePNJid(Kango, target);
      if (!target) {
        await Kango.sendMessage(m.chat, { react: { text: "❌", key: m.key } });
        return reply('WhatsApp did not provide a phone-number mapping for this privacy ID, so I cannot create a valid wa.me link.');
      }
    }
    const waLin = target.split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
    if (!waLin) return reply('*Could not resolve a valid phone number for this user.*');

    const waLink = `https://wa.me/${waLin}`;
    const message = `*WhatsApp Link:*\n${waLink}`;

    await Kango.sendMessage(m.chat, {
      text: message,
      quoted: m,
      contextInfo: {
        mentionedJid: [m.sender],
      },
    });

    await Kango.sendMessage(m.chat, {
      react: { text: "✅", key: m.key }
    });
  }
}];
