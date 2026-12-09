const updater = require('../../../lib/updater');

module.exports = [{
  command: ['update'],
  tags: ['owner'],
  help: ['update', 'update check', 'update now', 'update log', 'update version', 'update rollback'],
  operate: async ({ Kango, m, text, args, reply, isCreator, mess }) => {
    if (!isCreator) return reply(mess?.owner || '*You do not have permission to use this command.*');

    const input = String(text || (Array.isArray(args) ? args.join(' ') : '') || '').trim().toLowerCase();
    const action = input.split(/\s+/).filter(Boolean)[0] || 'check';

    try {
      if (action === 'version') {
        const status = await updater.getStatus();
        return reply(
          '*KANGO-XMD VERSION*\n' +
          'Installed: v' + status.currentVersion + '\n' +
          'Latest: ' + status.release.tag + '\n' +
          'Platform: ' + status.platform.toUpperCase() + '\n' +
          (status.isUpdateAvailable ? '🆕 An update is available.' : '✅ You are running the latest release.')
        );
      }

      if (action === 'log' || action === 'changelog') {
        const release = await updater.getLatestRelease();
        return reply(
          '*KANGO-XMD ' + release.tag + ' — RELEASE NOTES*\n\n' +
          updater.formatReleaseNotes(release.body, 2500) + '\n\n' +
          'Release: ' + release.url
        );
      }

      if (action === 'rollback') {
        const restored = await updater.rollbackLastUpdate();
        const platform = updater.getPlatform();
        await reply('✅ Restored the previous local version (' + restored + '). KANGO-XMD will now restart through your hosting process manager.');
        updater.scheduleLocalRestart();
        return;
      }

      if (action === 'now' || action === 'install') {
        const status = await updater.getStatus();
        if (!status.isUpdateAvailable) {
          return reply('✅ KANGO-XMD is already up to date (v' + status.currentVersion + ').');
        }

        const setupWarning = updater.platformSetupMessage(status.platform);
        if (setupWarning && ['render', 'railway', 'heroku'].includes(status.platform)) {
          return reply('⚙️ *Update setup is incomplete*\n\n' + setupWarning + '\n\nAdd the required values to your hosting environment, then restart KANGO-XMD.');
        }

        await Kango.sendMessage(m.chat, {
          text: '⏳ Preparing KANGO-XMD ' + status.release.tag + ' update. Please wait...',
          react: { text: '📦', key: m.key }
        });

        const outcome = await updater.performUpdate(status.release);
        if (typeof outcome === 'string') {
          return reply('✅ ' + outcome + '\n\nThe hosting platform will build and start the new deployment. This may take a few minutes.');
        }

        await reply('✅ ' + outcome.message);
        if (outcome.restart === 'pterodactyl') {
          setTimeout(() => {
            updater.restartPterodactyl().catch(error => {
              console.error('[KANGO-UPDATER] Pterodactyl restart request failed:', error.message);
            });
          }, 1800).unref?.();
        } else if (outcome.restart) {
          updater.scheduleLocalRestart();
        }
        return;
      }

      const status = await updater.getStatus();
      const state = status.isUpdateAvailable
        ? '🆕 *Update available:* ' + status.release.tag + '\nType .update now to install it.'
        : '✅ *KANGO-XMD is up to date.*';
      const setup = updater.platformSetupMessage(status.platform);
      return reply(
        '*KANGO-XMD UPDATE CENTER*\n\n' +
        'Installed: v' + status.currentVersion + '\n' +
        'Latest: ' + status.release.tag + '\n' +
        'Hosting: ' + updater.getPlatformSummary() + '\n\n' +
        state +
        (setup ? '\n\n⚙️ ' + setup : '') +
        '\n\nCommands: .update now, .update log, .update version'
      );
    } catch (error) {
      console.error('[KANGO-UPDATER] Command failed:', error.message);
      return reply('❌ *Update operation failed*\n' + error.message);
    }
  }
}];
