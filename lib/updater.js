// KANGO-XMD release updater: GitHub Releases + platform-aware deployment.
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const axios = require('axios');
const AdmZip = require('adm-zip');
const sharedStore = require('./database');

const ROOT = path.resolve(__dirname, '..');
const PACKAGE = require(path.join(ROOT, 'package.json'));
const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000;
const NOTIFY_KEY_PREFIX = 'updates:notified:';
const USER_AGENT = 'KANGO-XMD-Updater';

function settings() {
  const env = process.env;
  const configured = global.KANGO_CONFIG?.updates || {};
  return {
    repo: String(configured.githubRepo || env.UPDATE_GITHUB_REPO || 'OfficialKango/KANGO-XMD-V3').trim(),
    renderKey: configured.renderApiKey || env.RENDER_API_KEY || '',
    renderService: configured.renderServiceId || env.RENDER_SERVICE_ID || '',
    railwayToken: configured.railwayApiToken || env.RAILWAY_API_TOKEN || '',
    railwayService: configured.railwayServiceId || env.RAILWAY_SERVICE_ID || '',
    railwayEnvironment: configured.railwayEnvironmentId || env.RAILWAY_ENVIRONMENT_ID || '',
    herokuKey: configured.herokuApiKey || env.HEROKU_API_KEY || '',
    herokuApp: configured.herokuAppName || env.HEROKU_APP_NAME || '',
    pteroUrl: (configured.pterodactylPanelUrl || env.PTERODACTYL_PANEL_URL || '').replace(/\/+$/, ''),
    pteroServer: configured.pterodactylServerId || env.PTERODACTYL_SERVER_ID || '',
    pteroKey: configured.pterodactylApiKey || env.PTERODACTYL_API_KEY || ''
  };
}

function githubHeaders() {
  const cfg = settings();
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': USER_AGENT,
    'X-GitHub-Api-Version': '2022-11-28'
  };
  return headers;
}

function cleanVersion(value) {
  return String(value || '').trim().replace(/^v+/i, '');
}

function parseVersion(value) {
  const match = cleanVersion(value).match(/^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?/);
  return match ? {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    prerelease: match[4] || ''
  } : null;
}

function compareVersions(left, right) {
  const a = parseVersion(left);
  const b = parseVersion(right);
  if (!a || !b) return cleanVersion(left) === cleanVersion(right) ? 0 : null;
  for (const key of ['major', 'minor', 'patch']) {
    if (a[key] !== b[key]) return a[key] > b[key] ? 1 : -1;
  }
  if (a.prerelease === b.prerelease) return 0;
  if (!a.prerelease) return 1;
  if (!b.prerelease) return -1;
  return a.prerelease.localeCompare(b.prerelease);
}

function getPlatform() {
  if (process.env.RENDER) return 'render';
  if (process.env.RAILWAY_ENVIRONMENT_ID || process.env.RAILWAY_PROJECT_ID ||
      process.env.RAILWAY_SERVICE_ID || process.env.RAILWAY_STATIC_URL) return 'railway';
  if (process.env.DYNO || process.env.HEROKU_APP_NAME) return 'heroku';
  if (process.env.P_SERVER_UUID || process.env.P_SERVER_ID ||
      process.env.PTERODACTYL_SERVER_ID) return 'pterodactyl';
  if (process.env.DOCKER_CONTAINER || fs.existsSync('/.dockerenv')) return 'docker';
  if (process.env.pm_id !== undefined || process.env.PM_ID !== undefined) return 'pm2';
  return 'panel';
}

function platformSetupMessage(platform) {
  const cfg = settings();
  if (platform === 'render' && (!cfg.renderKey || !cfg.renderService)) {
    return 'For Render automatic updates, add your Render API key and service ID to the service environment.';
  }
  if (platform === 'railway' && (!cfg.railwayToken || !cfg.railwayService || !cfg.railwayEnvironment)) {
    return 'For Railway automatic updates, add your Railway API token, service ID and environment ID to the service variables.';
  }
  return '';
}

async function getLatestRelease() {
  const cfg = settings();
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(cfg.repo)) {
    throw new Error('UPDATE_GITHUB_REPO must use owner/repository format.');
  }
  const url = 'https://api.github.com/repos/' + cfg.repo + '/releases/latest';
  try {
    const response = await axios.get(url, { headers: githubHeaders(), timeout: 20000, maxRedirects: 5 });
    const data = response.data || {};
    if (!data.tag_name || !data.zipball_url || !data.tarball_url) {
      throw new Error('The latest GitHub release is missing its tag or source archive.');
    }
    return {
      tag: data.tag_name,
      version: cleanVersion(data.tag_name),
      name: data.name || data.tag_name,
      body: String(data.body || '').trim(),
      url: data.html_url || ('https://github.com/' + cfg.repo + '/releases'),
      zipballUrl: data.zipball_url,
      tarballUrl: data.tarball_url,
      publishedAt: data.published_at || null,
      repo: cfg.repo,
      commitSha: null
    };
  } catch (error) {
    const status = error.response?.status;
    if (status === 404) throw new Error('No published GitHub Release was found for ' + cfg.repo + '. Publish a release with a version tag first.');
    if (status === 401 || status === 403) throw new Error('GitHub denied release access (HTTP ' + status + '). Confirm the public release repository is available and GitHub API limits have not been exceeded.');
    if (status === 451) throw new Error('GitHub returned HTTP 451 for ' + cfg.repo + '. This repository is currently inaccessible to the updater; set UPDATE_GITHUB_REPO to the accessible official release repository.');
    throw new Error(error.message || 'Could not check GitHub Releases.');
  }
}

async function ensureCommitSha(release) {
  if (release.commitSha) return release.commitSha;
  const response = await axios.get(
    'https://api.github.com/repos/' + release.repo + '/commits/' + encodeURIComponent(release.tag),
    { headers: githubHeaders(), timeout: 20000 }
  );
  const sha = response.data?.sha;
  if (!sha) throw new Error('Could not resolve the release tag to a Git commit SHA.');
  release.commitSha = sha;
  return sha;
}

async function getStatus() {
  const release = await getLatestRelease();
  const comparison = compareVersions(release.version, PACKAGE.version);
  return {
    release,
    currentVersion: PACKAGE.version,
    isUpdateAvailable: comparison === null
      ? cleanVersion(release.version) !== cleanVersion(PACKAGE.version)
      : comparison > 0,
    platform: getPlatform()
  };
}

function formatReleaseNotes(body, maxLength = 1800) {
  const clean = String(body || '').replace(/\r/g, '').trim();
  if (!clean) return 'No release notes were provided.';
  return clean.length > maxLength ? clean.slice(0, maxLength - 20).trimEnd() + '\n…(notes shortened)' : clean;
}

function updateNotification(release, currentVersion) {
  return [
    '🚀 *KANGO-XMD UPDATE AVAILABLE*',
    '',
    '*New version:* ' + release.tag,
    '*Installed version:* v' + cleanVersion(currentVersion),
    '',
    '*What changed:*',
    formatReleaseNotes(release.body, 1300),
    '',
    'When you are ready, type *.update now* to install it.',
    'Use *.update log* to read the release notes again.'
  ].join('\n');
}

async function notifyConnectedNumber(Kango, release) {
  const key = NOTIFY_KEY_PREFIX + release.tag;
  if (await sharedStore.get(key)) return false;
  const target = typeof Kango.decodeJid === 'function'
    ? Kango.decodeJid(Kango.user.id)
    : String(Kango.user.id || '').replace(/:\d+@/, '@');
  if (!target) return false;
  await Kango.sendMessage(target, { text: updateNotification(release, PACKAGE.version) });
  await sharedStore.set(key, { tag: release.tag, notifiedAt: Date.now() });
  return true;
}

let monitorTimer = null;
let monitorInitialTimer = null;
let monitorSocket = null;
let monitorRunning = false;
let lastMonitorError = '';

async function checkAndNotify() {
  if (!monitorSocket || monitorRunning) return;
  monitorRunning = true;
  try {
    const status = await getStatus();
    lastMonitorError = '';
    if (status.isUpdateAvailable) {
      await notifyConnectedNumber(monitorSocket, status.release);
    }
  } catch (error) {
    if (lastMonitorError !== error.message) {
      console.warn('[KANGO-UPDATER] Release check skipped: ' + error.message);
      lastMonitorError = error.message;
    }
  } finally {
    monitorRunning = false;
  }
}

function startMonitor(Kango) {
  monitorSocket = Kango;
  if (monitorTimer) return;
  const initialDelay = 30000 + Math.floor(Math.random() * 90000);
  monitorInitialTimer = setTimeout(() => { void checkAndNotify(); }, initialDelay);
  monitorTimer = setInterval(() => { void checkAndNotify(); }, CHECK_INTERVAL_MS);
  monitorInitialTimer.unref?.();
  monitorTimer.unref?.();
}

async function getCommitSha(release) {
  try {
    return await ensureCommitSha(release);
  } catch (error) {
    throw new Error('Could not resolve the release commit. Confirm the release tag exists in the repository: ' + error.message);
  }
}

async function triggerRender(release) {
  const cfg = settings();
  if (!cfg.renderKey || !cfg.renderService) throw new Error(platformSetupMessage('render'));
  const commitSha = await getCommitSha(release);
  const response = await axios.post(
    'https://api.render.com/v1/services/' + encodeURIComponent(cfg.renderService) + '/deploys',
    { commitId: commitSha },
    {
      headers: { Authorization: 'Bearer ' + cfg.renderKey, Accept: 'application/json', 'Content-Type': 'application/json' },
      timeout: 20000
    }
  );
  return 'Render accepted the deployment request (deploy ' + (response.data?.id || 'queued') + '). The service must be connected to the repository containing this release commit.';
}

async function triggerRailway(release) {
  const cfg = settings();
  if (!cfg.railwayToken || !cfg.railwayService || !cfg.railwayEnvironment) throw new Error(platformSetupMessage('railway'));
  const commitSha = await getCommitSha(release);
  const query = 'mutation serviceInstanceDeployV2($serviceId: String!, $environmentId: String!, $commitSha: String!) { serviceInstanceDeployV2(serviceId: $serviceId, environmentId: $environmentId, commitSha: $commitSha) }';
  const response = await axios.post(
    'https://backboard.railway.com/graphql/v2',
    { query, variables: { serviceId: cfg.railwayService, environmentId: cfg.railwayEnvironment, commitSha } },
    { headers: { Authorization: 'Bearer ' + cfg.railwayToken, 'Content-Type': 'application/json' }, timeout: 20000 }
  );
  if (response.data?.errors?.length) throw new Error(response.data.errors.map(item => item.message).join('; '));
  return 'Railway accepted the deployment request. The service must be connected to a repository containing this release commit.';
}

async function triggerHeroku(release) {
  const cfg = settings();
  if (!cfg.herokuKey || !cfg.herokuApp) throw new Error(platformSetupMessage('heroku'));

  const herokuHeaders = {
    Authorization: 'Bearer ' + cfg.herokuKey,
    Accept: 'application/vnd.heroku+json; version=3'
  };

  const appResponse = await axios.get(
    'https://api.heroku.com/apps/' + encodeURIComponent(cfg.herokuApp),
    { headers: herokuHeaders, timeout: 20000 }
  );
  const stackName = appResponse.data?.stack?.name || appResponse.data?.stack || '';
  if (String(stackName).toLowerCase() === 'container') {
    throw new Error('This Heroku app uses the container stack. Heroku container apps must build and push a Docker image to Container Registry before releasing it; the Build API source-tarball updater only supports buildpack-based apps. Use a buildpack app for .update now, or deploy the container image through CI.');
  }

  // Download the exact tagged source with the bot's GitHub read token. Uploading
  // through Heroku's Sources API also supports private GitHub release repositories.
  const archiveResponse = await axios.get(release.tarballUrl, {
    headers: githubHeaders(),
    responseType: 'arraybuffer',
    timeout: 60000,
    maxContentLength: 120 * 1024 * 1024
  });
  const sourceArchive = Buffer.from(archiveResponse.data);
  if (!sourceArchive.length) throw new Error('GitHub returned an empty Heroku source archive.');
  const checksum = 'SHA256:' + crypto.createHash('sha256').update(sourceArchive).digest('hex');

  const sourceResponse = await axios.post(
    'https://api.heroku.com/apps/' + encodeURIComponent(cfg.herokuApp) + '/sources',
    {},
    { headers: { ...herokuHeaders, 'Content-Type': 'application/json' }, timeout: 20000 }
  );
  const sourceBlob = sourceResponse.data?.source_blob || {};
  if (!sourceBlob.put_url || !sourceBlob.get_url) {
    throw new Error('Heroku did not return the temporary source upload URLs.');
  }

  await axios.put(sourceBlob.put_url, sourceArchive, {
    headers: { 'Content-Type': null },
    timeout: 90000,
    maxBodyLength: Infinity,
    maxContentLength: Infinity,
    transformRequest: [data => data]
  });

  const buildResponse = await axios.post(
    'https://api.heroku.com/apps/' + encodeURIComponent(cfg.herokuApp) + '/builds',
    {
      source_blob: {
        url: sourceBlob.get_url,
        checksum,
        version: release.tag,
        version_description: formatReleaseNotes(release.body, 500)
      }
    },
    {
      headers: { ...herokuHeaders, 'Content-Type': 'application/json' },
      timeout: 30000
    }
  );
  return 'Heroku accepted the tagged source build (build ' + (buildResponse.data?.id || 'queued') + '). Heroku will build and release it.';
}

function protectedPath(relative) {
  const parts = relative.split('/').filter(Boolean);
  if (!parts.length) return true;
  const protectedNames = new Set([
    'node_modules', 'session', 'data', 'tmp', 'logs', 'backups', '.backups',
    '.git', '.cache', '.kango-updater', '.npm_pkg', 'Music', 'Media'
  ]);
  if (parts.some(part => protectedNames.has(part))) return true;
  if (relative === '.env' || (relative.startsWith('.env.') && relative !== '.env.example')) return true;
  if (['ecosystem.config.js', 'database.json', 'kango-db.json'].includes(relative)) return true;
  return false;
}

function safeArchiveEntries(zip, rootPrefix) {
  const result = [];
  for (const entry of zip.getEntries()) {
    if (entry.isDirectory) continue;
    let name = entry.entryName.replace(/\\/g, '/');
    if (name.startsWith('/') || name.split('/').includes('..')) throw new Error('Release archive contains an unsafe path.');
    if (rootPrefix && name.startsWith(rootPrefix + '/')) name = name.slice(rootPrefix.length + 1);
    if (!name || protectedPath(name)) continue;
    const target = path.resolve(ROOT, name);
    if (!target.startsWith(ROOT + path.sep)) throw new Error('Release archive attempted to write outside the bot folder.');
    result.push({ entry, relative: name, target });
  }
  return result;
}

function dependencySignature(pkg) {
  return JSON.stringify({
    dependencies: pkg.dependencies || {},
    optionalDependencies: pkg.optionalDependencies || {},
    peerDependencies: pkg.peerDependencies || {}
  });
}

function restoreTouchedFiles(touched, backupDir) {
  for (const relative of touched) {
    const target = path.join(ROOT, relative);
    const backup = path.join(backupDir, relative);
    if (fs.existsSync(backup)) {
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.copyFileSync(backup, target);
    } else {
      fs.rmSync(target, { force: true });
    }
  }
}

async function installRelease(release) {
  const response = await axios.get(release.zipballUrl, {
    headers: githubHeaders(),
    responseType: 'arraybuffer',
    timeout: 60000,
    maxContentLength: 120 * 1024 * 1024,
    maxBodyLength: 120 * 1024 * 1024
  });
  const archiveBuffer = Buffer.from(response.data);
  if (!archiveBuffer.length) throw new Error('GitHub returned an empty release archive.');
  const archiveHash = crypto.createHash('sha256').update(archiveBuffer).digest('hex');
  const zip = new AdmZip(archiveBuffer);
  const entries = zip.getEntries();
  const packageEntry = entries.find(entry => !entry.isDirectory && /(^|\/)package\.json$/.test(entry.entryName));
  const indexEntry = entries.find(entry => !entry.isDirectory && /(^|\/)index\.js$/.test(entry.entryName));
  if (!packageEntry || !indexEntry) throw new Error('Release archive does not look like a KANGO-XMD project (index.js/package.json missing).');
  const rootPrefix = packageEntry.entryName.replace(/\\/g, '/').split('/')[0];
  const releasePackage = JSON.parse(packageEntry.getData().toString('utf8'));
  if (releasePackage.name !== 'KANGO-XMD') throw new Error('Release package name is not KANGO-XMD.');
  if (compareVersions(releasePackage.version, release.version) !== 0) {
    throw new Error('Release tag ' + release.tag + ' does not match package.json version ' + releasePackage.version + '. Update the package version before publishing.');
  }

  const files = safeArchiveEntries(zip, rootPrefix);
  if (!files.some(file => file.relative === 'index.js') || !files.some(file => file.relative === 'package.json')) {
    throw new Error('Release archive root is incomplete.');
  }

  const backupRoot = path.join(ROOT, '.kango-updater', 'backups');
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const safeTag = release.tag.replace(/[^A-Za-z0-9._-]/g, '_');
  const backupDir = path.join(backupRoot, stamp + '-' + safeTag);
  fs.mkdirSync(backupDir, { recursive: true, mode: 0o700 });

  const touched = [];
  const oldPackage = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const oldLockPath = path.join(ROOT, 'package-lock.json');
  const oldLockHash = fs.existsSync(oldLockPath)
    ? crypto.createHash('sha256').update(fs.readFileSync(oldLockPath)).digest('hex')
    : '';
  let dependenciesChanged = false;
  try {
    for (const file of files) {
      touched.push(file.relative);
      if (fs.existsSync(file.target)) {
        const stat = fs.statSync(file.target);
        if (!stat.isFile()) throw new Error('Cannot safely replace non-file path: ' + file.relative);
        const backup = path.join(backupDir, file.relative);
        fs.mkdirSync(path.dirname(backup), { recursive: true });
        fs.copyFileSync(file.target, backup);
      }
    }

    for (const file of files) {
      fs.mkdirSync(path.dirname(file.target), { recursive: true });
      fs.writeFileSync(file.target, file.entry.getData(), { mode: 0o644 });
    }

    const newPackage = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
    const newLockHash = fs.existsSync(oldLockPath)
      ? crypto.createHash('sha256').update(fs.readFileSync(oldLockPath)).digest('hex')
      : '';
    dependenciesChanged = dependencySignature(oldPackage) !== dependencySignature(newPackage) ||
      oldLockHash !== newLockHash;
    if (dependenciesChanged) {
      execFileSync('npm', ['install', '--omit=dev', '--no-audit', '--no-fund'], {
        cwd: ROOT,
        timeout: 240000,
        stdio: 'pipe',
        env: process.env
      });
    }

    const manifest = {
      tag: release.tag,
      backupDir,
      files: touched,
      archiveSha256: archiveHash,
      createdAt: new Date().toISOString()
    };
    fs.mkdirSync(path.join(ROOT, '.kango-updater'), { recursive: true, mode: 0o700 });
    fs.writeFileSync(path.join(ROOT, '.kango-updater', 'last-backup.json'), JSON.stringify(manifest, null, 2), { mode: 0o600 });
    fs.writeFileSync(path.join(ROOT, '.kango-updater', 'installed-release.json'), JSON.stringify({
      tag: release.tag,
      archiveSha256: archiveHash,
      installedAt: new Date().toISOString()
    }, null, 2), { mode: 0o600 });

    const backups = fs.readdirSync(backupRoot).filter(name => fs.statSync(path.join(backupRoot, name)).isDirectory()).sort().reverse();
    for (const old of backups.slice(3)) fs.rmSync(path.join(backupRoot, old), { recursive: true, force: true });
    return { backupDir, archiveSha256: archiveHash, filesUpdated: files.length };
  } catch (error) {
    try {
      restoreTouchedFiles(touched, backupDir);
      if (dependenciesChanged) {
        try {
          execFileSync('npm', ['install', '--omit=dev', '--no-audit', '--no-fund'], {
            cwd: ROOT, timeout: 240000, stdio: 'pipe', env: process.env
          });
        } catch (dependencyRestoreError) {
          console.error('[KANGO-UPDATER] Previous dependencies could not be reinstalled:', dependencyRestoreError.message);
        }
      }
    } catch (restoreError) {
      console.error('[KANGO-UPDATER] Automatic rollback failed:', restoreError.message);
    }
    throw new Error('Update was rolled back: ' + error.message);
  }
}

async function rollbackLastUpdate() {
  const manifestPath = path.join(ROOT, '.kango-updater', 'last-backup.json');
  if (!fs.existsSync(manifestPath)) throw new Error('No local update backup is available.');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  if (!manifest.backupDir || !Array.isArray(manifest.files)) throw new Error('The update backup manifest is invalid.');
  const currentPackage = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const backupPackagePath = path.join(manifest.backupDir, 'package.json');
  const previousPackage = fs.existsSync(backupPackagePath)
    ? JSON.parse(fs.readFileSync(backupPackagePath, 'utf8'))
    : null;
  restoreTouchedFiles(manifest.files, manifest.backupDir);
  if (previousPackage && dependencySignature(currentPackage) !== dependencySignature(previousPackage)) {
    try {
      execFileSync('npm', ['install', '--omit=dev', '--no-audit', '--no-fund'], {
        cwd: ROOT, timeout: 240000, stdio: 'pipe', env: process.env
      });
    } catch (error) {
      throw new Error('Previous source files were restored, but dependency restoration failed: ' + error.message);
    }
  }
  fs.rmSync(manifestPath, { force: true });
  return manifest.tag || 'previous version';
}

async function performUpdate(release) {
  const platform = getPlatform();
  if (platform === 'render') return triggerRender(release);
  if (platform === 'railway') return triggerRailway(release);
  if (platform === 'heroku') {
    throw new Error('Heroku deployments must be rebuilt from the connected GitHub repository or container pipeline. Use the Heroku dashboard to deploy the new release; updating files inside a running dyno will not persist.');
  }
  if (platform === 'docker') {
    throw new Error('This installation runs in a Docker image. Update the image from the new GitHub release using your hosting platform, then redeploy it.');
  }

  const result = await installRelease(release);
  return {
    message: 'Release ' + release.tag + ' installed and backed up (' + result.filesUpdated + ' files). KANGO-XMD will now restart through your hosting process manager. If it does not come back online, start it once from your panel.',
    local: true,
    result,
    restart: true
  };
}

async function restartPterodactyl() {
  // Kept as a backwards-compatible no-op. Panel restarts are handled by the process supervisor.
  return false;
}

function scheduleLocalRestart() {
  setTimeout(() => {
    if (typeof global.restartKango === 'function') {
      void global.restartKango('OWNER_UPDATE_COMMAND');
    } else {
      // PM2 and panels with restart-on-exit enabled will start the process again.
      process.exit(1);
    }
  }, 1800).unref?.();
}

function getPlatformSummary() {
  const platform = getPlatform();
  const missing = platformSetupMessage(platform);
  if (platform === 'docker') return 'DOCKER — rebuild/redeploy required';
  return platform.toUpperCase() + (missing ? ' — add hosting API details' : ' — automatic local update');
}

module.exports = {
  getLatestRelease,
  getStatus,
  getPlatform,
  getPlatformSummary,
  platformSetupMessage,
  formatReleaseNotes,
  startMonitor,
  performUpdate,
  rollbackLastUpdate,
  restartPterodactyl,
  scheduleLocalRestart,
  cleanVersion
};
