const { getFun } = require('../../../kango/fun-api');
module.exports = [{
  command: ['quotes'],
  operate: async ({ reply }) => {
    try { const data = await getFun('quote'); return reply('*QUOTE:* ' + data.quote + '\\n\\n*AUTHOR:* ' + data.author); }
    catch (error) { console.error('Quote command error:', error.message); return reply('❌ Could not fetch a quote right now. Please try again.'); }
  }
}];
