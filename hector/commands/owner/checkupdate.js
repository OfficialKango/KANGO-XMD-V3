const updater = require('../../../lib/updater');

module.exports = [{
  command: ['checkupdate', 'check'],
  tags: ['owner'],
  help: ['checkupdate'],
  operate: async ({ reply, isCreator, mess }) => {
    if (!isCreator) return reply(mess?.owner || '*You do not have permission to use this command.*');
    try {
      const status = await updater.getStatus();
      if (!status.isUpdateAvailable) {
        return reply(
          '✅ *KANGO-XMD is up to date.*\n' +
          'Installed: v' + status.currentVersion + '\n' +
          'Latest: ' + status.release.tag
        );
      }
      return reply(
        '🚀 *A new KANGO-XMD release is available!*\n' +
        'Installed: v' + status.currentVersion + '\n' +
        'Latest: ' + status.release.tag + '\n\n' +
        'Type .update now when you are ready to install it.'
      );
    } catch (error) {
      console.error('[KANGO-UPDATER] Check failed:', error.message);
      return reply('⚠️ Could not check GitHub Releases: ' + error.message);
    }
  }
}];
