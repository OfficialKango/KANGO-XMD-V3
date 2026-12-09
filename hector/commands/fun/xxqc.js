const { postFun } = require('../../../kango/fun-api');
const { resolvePNJid } = require('../../../kango/isAdmin');
const colorMap = {
  pink:'#f68ac9',blue:'#6cace4',red:'#f44336',green:'#4caf50',yellow:'#ffeb3b',purple:'#9c27b0',darkblue:'#0d47a1',lightblue:'#03a9f4',ash:'#9e9e9e',orange:'#ff9800',black:'#000000',white:'#ffffff',teal:'#008080',lightpink:'#FFC0CB',chocolate:'#A52A2A',salmon:'#FFA07A',magenta:'#FF00FF',tan:'#D2B48C',wheat:'#F5DEB3',deeppink:'#FF1493',fire:'#B22222',skyblue:'#00BFFF',brightskyblue:'#1E90FF',hotpink:'#FF69B4',lightskyblue:'#87CEEB',seagreen:'#20B2AA',darkred:'#8B0000',orangered:'#FF4500',cyan:'#48D1CC',violet:'#BA55D3',mossgreen:'#00FF7F',darkgreen:'#008000',navyblue:'#191970',darkorange:'#FF8C00',darkpurple:'#9400D3',fuchsia:'#FF00FF',darkmagenta:'#8B008B',darkgray:'#2F4F4F',peachpuff:'#FFDAB9',darkishgreen:'#BDB76B',darkishred:'#DC143C',goldenrod:'#DAA520',darkishgray:'#696969',darkishpurple:'#483D8B',gold:'#FFD700',silver:'#C0C0C0'
};
module.exports = [{
  command: ['xxqc'],
  operate: async ({ Kango, m, reply, prefix, command, text }) => {
    if (!text) return reply('Example: ' + prefix + command + ' pink hello\\n\\nAvailable colours: ' + Object.keys(colorMap).join(', '));
    if (text.length > 100) return reply('Max 100 characters.');
    const parts = text.trim().split(/\s+/); const colorName = parts.shift().toLowerCase(); const message = parts.join(' ');
    if (!message) return reply('Please add the quote text after the colour.');
    const backgroundColor = colorMap[colorName]; if (!backgroundColor) return reply('The selected colour is not available.');
    try {
      const pushname = await Kango.getName(m.sender);
      const profileJid = m.sender?.endsWith('@lid') ? (await resolvePNJid(Kango, m.sender)) || m.sender : m.sender;
      let avatar = '';
      try { avatar = await Kango.profilePictureUrl(profileJid, 'image', 12000); }
      catch (_) { try { avatar = await Kango.profilePictureUrl(profileJid, 'preview', 12000); } catch (_) {} }
      const data = await postFun('quote-card', { text: message, name: pushname, color: backgroundColor, avatar });
      const buffer = Buffer.from(data.image, 'base64');
      await Kango.sendImageAsSticker(m.chat, buffer, m, { packname: global.packname, author: global.author });
    } catch (error) {
      console.error('XXQC command error:', error.message);
      return reply('❌ Could not generate the quote sticker right now. Please try again.');
    }
  }
}];
