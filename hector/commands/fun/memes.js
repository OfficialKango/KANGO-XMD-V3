const { getFun } = require('../../../kango/fun-api');
module.exports = [{
  command: ['memes', 'meme'],
  operate: async ({ Kango, m, reply }) => {
    try { const data = await getFun('meme'); for (const meme of data.memes || []) await Kango.sendMessage(m.chat, { image: { url: meme.url }, caption: meme.name || '😂 KANGO MEME' }, { quoted: m }); }
    catch (error) { console.error('Meme command error:', error.message); return reply('❌ Could not fetch memes right now. Please try again.'); }
  }
}];
