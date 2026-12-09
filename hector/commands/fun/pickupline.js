const { getFun } = require('../../../kango/fun-api');
module.exports = [{
  command: ['pickupline'],
  operate: async ({ reply }) => {
    try { const data = await getFun('pickupline'); return reply('*PICKUP LINE:* ' + data.pickupline); }
    catch (error) { console.error('Pickup line command error:', error.message); return reply('❌ Could not fetch a pickup line right now. Please try again.'); }
  }
}];
