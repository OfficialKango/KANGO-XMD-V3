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
  command: ['alive', 'uptime'],
  operate: async ({ Kango, m, reply, versions }) => {
    const startedAt = performance.now();
    const botName = global.botname || 'KANGO-XMD';
    const ownerName = global.ownername || 'Hector Manuel';
    const userName = m.pushName || 'there';

    const formatBytes = (bytes) => {
      if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
      const units = ['B', 'KB', 'MB', 'GB', 'TB'];
      let value = bytes;
      let unit = 0;
      while (value >= 1024 && unit < units.length - 1) {
        value /= 1024;
        unit += 1;
      }
      return value.toFixed(unit === 0 ? 0 : 2) + ' ' + units[unit];
    };

    const formatUptime = (seconds) => {
      const total = Math.max(0, Math.floor(Number(seconds) || 0));
      const days = Math.floor(total / 86400);
      const hours = Math.floor((total % 86400) / 3600);
      const minutes = Math.floor((total % 3600) / 60);
      const secs = total % 60;
      return [
        days ? days + 'd' : '',
        hours ? hours + 'h' : '',
        minutes ? minutes + 'm' : '',
        secs + 's',
      ].filter(Boolean).join(' ');
    };

    try {
      await Kango.sendMessage(m.chat, { react: { text: '💚', key: m.key } });

      const responseTime = Math.max(0, performance.now() - startedAt).toFixed(0);
      const memory = process.memoryUsage();
      const totalMemory = os.totalmem();
      const platform = os.platform() + ' ' + os.release();
      const cpuModel = os.cpus()[0]?.model || 'Unavailable';
      const version = versions || '2.4.1';

      const mono = String.fromCharCode(96);
      const aliveMessage =
        '*👑 ' + botName + '*\n\n' +
        '_👋 Hello, ' + userName + '!_\n' +
        '*✅ Status:* _Online_\n\n' +
        '*📊 SYSTEM*\n' +
        '⚡ *Ping:* ' + mono + responseTime + ' ms' + mono + '\n' +
        '⏱ *Uptime:* ' + mono + formatUptime(process.uptime()) + mono + '\n' +
        '🧠 *Bot RAM:* ' + mono + formatBytes(memory.rss) + mono + '\n' +
        '💾 *Free RAM:* ' + mono + formatBytes(os.freemem()) + mono + '\n\n' +
        '*🛠 DETAILS*\n' +
        '📦 *Version:* ' + mono + version + mono + '\n' +
        '🖥 *Platform:* ' + mono + os.platform() + mono + '\n' +
        '🟢 *Node.js:* ' + mono + process.version + mono + '\n\n' +
        '_✨ Ready to help_\n' +
        '> _Powered by_ *' + ownerName + '*';

      await Kango.sendMessage(m.chat, {
        image: botImage,
        caption: aliveMessage,
      }, { quoted: m });

      await Kango.sendMessage(m.chat, { react: { text: '✅', key: m.key } });
    } catch (error) {
      console.error('[alive] failed:', error);
      await reply('Unable to load ' + botName + ' status right now.');
      await Kango.sendMessage(m.chat, { react: { text: '⚠️', key: m.key } });
    }
  }
}];