// KANGO-XMD configuration
'use strict';

const fs = require('fs');
const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '.env'), override: false });

const { color } = require('./kango/color');
const env = process.env;

const requestedDatabaseType = String(env.DB_TYPE || 'sqlite').trim().toLowerCase();

const databaseAliases = { postgresql: 'postgres', mariadb: 'mysql', mongo: 'mongodb', file: 'none' };

const databaseType = databaseAliases[requestedDatabaseType] || requestedDatabaseType;

const databaseUrls = {
  postgres: env.DATABASE_URL || '',
  mysql: env.DATABASE_URL || '',
  supabase: env.SUPABASE_DB_URL || '',
  mongodb: env.MONGO_URI || '',
  redis: env.REDIS_URL || ''
};

const config = {
  sessionId: env.SESSION_ID || '',

  sessionDir: './session',

  ownerNumber: env.OWNER_NUMBER || '',

  botName: env.BOT_NAME || 'KANGO-XMD',

  ownerName: env.OWNER_NAME || 'Hector Manuel',

  sudo: (env.SUDO || '').split(',').map(value => value.trim()).filter(Boolean),

  stickerPackName: env.STICKER_PACK_NAME || 'KANGO-XMD',

  stickerAuthorName: env.STICKER_AUTHOR_NAME || 'Hector',

  watermark: env.GL_WM || '> ©KANGO-XMD',

  contextLink: env.PLINK || 'https://youtube.com/@official_manuel',

  timezone: env.TIMEZONE || 'Africa/Accra',

  port: Number(env.PORT || 3000),

  githubToken: env.GITHUB_TOKEN || '',

  herokuApiKey: env.HEROKU_API_KEY || '',

  herokuAppName: env.HEROKU_APP_NAME || '',

  kangoApiBaseUrl: env.KANGO_API_BASE_URL || 'https://api.officialkango.online/api',

  kangoApiKey: env.KANGO_API_KEY || '',

  updates: {
    githubRepo: env.UPDATE_GITHUB_REPO || 'OfficialKango/KANGO-XMD-V3',

    githubToken: env.UPDATE_GITHUB_TOKEN || env.GITHUB_TOKEN || '',

    renderApiKey: env.RENDER_API_KEY || '',

    renderServiceId: env.RENDER_SERVICE_ID || '',

    railwayApiToken: env.RAILWAY_API_TOKEN || '',

    railwayServiceId: env.RAILWAY_SERVICE_ID || '',

    railwayEnvironmentId: env.RAILWAY_ENVIRONMENT_ID || '',

    herokuApiKey: env.HEROKU_API_KEY || '',

    herokuAppName: env.HEROKU_APP_NAME || '',

    pterodactylPanelUrl: (env.PTERODACTYL_PANEL_URL || '').replace(/\/+$/, ''),

    pterodactylServerId: env.PTERODACTYL_SERVER_ID || '',

    pterodactylApiKey: env.PTERODACTYL_API_KEY || ''
  },

  database: {
    type: databaseType,

    url: databaseUrls[databaseType] || '',

    prefix: 'kango',

    sqlitePath: env.SQLITE_PATH || './data/kango-auth.db',

    appSqlitePath: './data/kango-settings.db',

    messageSqlitePath: './data/messages.sqlite',

    fileDbPath: './data/file-database.json',

    fileMessageStorePath: './data/file-message-store.json'
  }
};

Object.freeze(config.updates);
Object.freeze(config.database);
Object.freeze(config);

global.KANGO_CONFIG = config;
global.SESSION_ID = config.sessionId;
global.botname = config.botName;
global.ownernumber = config.ownerNumber;
global.sudo = config.sudo;
global.ownername = config.ownerName;
global.packname = config.stickerPackName;
global.timezones = config.timezone;
global.author = config.stickerAuthorName;
global.dbToken = config.githubToken;
global.plink = config.contextLink;
global.wm = config.watermark;

global.mess = {
  done: '*Done*',
  success: '©kango-xmd',
  owner: '*You don\'t have permission to use this command!*',
  group: '*This feature becomes available when you use it in a group!*',
  admin: '*You’ll unlock this feature with me as an admin!*',
  notadmin: '*This feature will work once you become an admin. A way of ensuring order!*'
};

const file = require.resolve(__filename);

fs.watchFile(file, () => {
  fs.unwatchFile(file);
  console.log(color('Updated ' + __filename, 'red'));
  delete require.cache[file];
  require(file);
});

module.exports = config;
