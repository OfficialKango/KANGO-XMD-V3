const os = require('os');
const fs = require('fs');
const fetch = require('node-fetch');
const axios = require('axios');
const moment = require('moment-timezone');
const { formatSize, checkBandwidth, runtime } = require('../../../kango/myfunc');
const checkDiskSpace = require('check-disk-space').default;
const performance = require('perf_hooks').performance;
const botImage = fs.readFileSync("./media/images/kango5.jpg");

module.exports = [{
  command: ['time', 'date'],
  operate: async ({ m, reply }) => {
    const timezone = global.timezones || 'Africa/Accra';
    const now = moment().tz(timezone);

    const timeInfo = `
*🕰️✨  𝗧𝗜𝗠𝗘 & 𝗗𝗔𝗧𝗘  ✨🕰️*

📅 *Day:* ${now.format('dddd')}
⏰ *Current Time:* ${now.format('HH:mm:ss')}
📆 *Date Today:* ${now.format('LL')}
🌍 *Timezone:* ${timezone}

══════════════════
`;

    reply(timeInfo.trim());
  }
}];