const { getFun } = require('../../../kango/fun-api');
module.exports = [{
  command: ['trivia'],
  operate: async ({ Kango, m, reply }) => {
    try {
      const data = await getFun('trivia');
      const choices = (data.options || []).map((option, i) => String.fromCharCode(65 + i) + '. ' + option).join('\\n');
      await Kango.sendMessage(m.chat, { text: '🧠 *TRIVIA* (' + data.difficulty + ')\\n\\n' + data.question + '\\n\\n' + choices + '\\n\\nThink you know the answer? I will reveal it in 20 seconds.' }, { quoted: m });
      setTimeout(async () => { try { await Kango.sendMessage(m.chat, { text: '✅ *Answer:* ' + data.answer }); } catch (error) { console.error('Trivia answer delivery error:', error.message); } }, 20000);
    } catch (error) { console.error('Trivia command error:', error.message); return reply('❌ Could not fetch a trivia question right now. Please try again.'); }
  }
}];
