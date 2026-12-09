const { getFun } = require('../../../kango/fun-api');
module.exports = [{
  command: ['fact'],
  operate: async ({ reply }) => {
    try { const data = await getFun('fact'); return reply('*FACT:* ' + data.fact); }
    catch (error) { console.error('Fact command error:', error.message); return reply('❌ Could not fetch a fact right now. Please try again.'); }
  }
}];
