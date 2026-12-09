const { getFun } = require('../../../kango/fun-api');
module.exports = [{
  command: ['jokes', 'joke'],
  operate: async ({ Kango, m, reply }) => {
    try { const data = await getFun('joke'); return Kango.sendMessage(m.chat, { text: data.joke }, { quoted: m }); }
    catch (error) { console.error('Joke command error:', error.message); return reply('❌ Could not fetch a joke right now. Please try again.'); }
  }
}];
