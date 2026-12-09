'use strict';
const fs = require('fs');
const path = require('path');
const config = require('../../settings');
const { DatabaseSync } = require('node:sqlite');
const TYPE = config.database.type;
const PREFIX = 'kango';
let client;
let model;
let sqliteClient;
let initPromise;

function migrateSqliteStateToFileFallback() {
  const file = path.resolve(config.database.fileDbPath);
  let fallback = {};
  try {
    const raw = fs.readFileSync(file, 'utf8');
    fallback = raw.trim() ? JSON.parse(raw) : {};
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  if (fallback.__sqlite_exported__ === true) return;

  const sourcePath = path.resolve(config.database.appSqlitePath);
  if (!fs.existsSync(sourcePath)) return;
  let source;
  try { source = new DatabaseSync(sourcePath, { readOnly: true }); }
  catch (error) { console.warn('[KANGO-DB] Could not read SQLite source for file fallback migration:', error.message); return; }
  let imported = false;
  try {
    const tables = new Set(source.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(row => row.name));
    if (tables.has('global_settings') && tables.has('group_settings') && tables.has('app_state')) {
      const state = { settings: {}, chats: {} };
      for (const row of source.prepare('SELECT setting_key,value_json FROM global_settings').all()) state.settings[row.setting_key] = JSON.parse(row.value_json);
      for (const row of source.prepare('SELECT group_jid,setting_key,value_json FROM group_settings ORDER BY group_jid').all()) {
        state.chats[row.group_jid] ||= {};
        const value = JSON.parse(row.value_json);
        if (row.setting_key === '__value__') state.chats[row.group_jid] = value;
        else state.chats[row.group_jid][row.setting_key] = value;
      }
      for (const row of source.prepare('SELECT state_key,value_json FROM app_state').all()) state[row.state_key] = JSON.parse(row.value_json);
      if (Object.keys(state.settings).length || Object.keys(state.chats).length || Object.keys(state).length > 2) {
        fallback['settings:all'] = state;
        imported = true;
      }
    }
    if (tables.has('persistent_kv')) {
      for (const row of source.prepare('SELECT key,value_json FROM persistent_kv').all()) {
        fallback[row.key] = JSON.parse(row.value_json);
        imported = true;
      }
    }
  } catch (error) {
    console.warn('[KANGO-DB] SQLite-to-file fallback migration skipped:', error.message);
    return;
  } finally {
    source.close();
  }
  if (!imported) return;
  fallback.__sqlite_exported__ = true;
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const temporary = file + '.sqlite-export.tmp';
  fs.writeFileSync(temporary, JSON.stringify(fallback), { mode: 0o600 });
  fs.renameSync(temporary, file);
  try { fs.chmodSync(file, 0o600); } catch (_) {}
  console.log('[KANGO-DB] Exported current SQLite application state to DB_TYPE=none file fallback.');
}

function getSqliteClient() {
  if (sqliteClient) return sqliteClient;
  const filename = path.resolve(config.database.appSqlitePath);
  fs.mkdirSync(path.dirname(filename), { recursive: true, mode: 0o700 });
  sqliteClient = new DatabaseSync(filename);
  try { fs.chmodSync(filename, 0o600); } catch (_) {}
  sqliteClient.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS persistent_kv (key TEXT PRIMARY KEY, value_json TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);');
  return sqliteClient;
}

async function migrateSqliteStateToShared() {
  const type = selectedType();
  if (type === 'sqlite' || type === 'none') return { skipped: true, reason: type };
  await init();
  const marker = 'migration:sqlite-app-state-exported';
  if (await get(marker)) return { skipped: true, reason: 'already-migrated' };
  const sourcePath = path.resolve(config.database.appSqlitePath);
  if (!fs.existsSync(sourcePath)) {
    await set(marker, { completed_at: new Date().toISOString(), source: sourcePath, empty: true });
    return { importedSettings: false, importedKeys: 0 };
  }
  let source;
  try { source = new DatabaseSync(sourcePath, { readOnly: true }); }
  catch (error) { throw new Error('[KANGO-DB] Cannot open SQLite application database for shared-backend migration: ' + error.message); }
  let importedSettings = false;
  let importedKeys = 0;
  try {
    const tables = new Set(source.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(row => row.name));
    if (tables.has('global_settings') && tables.has('group_settings') && tables.has('app_state')) {
      const state = { settings: {}, chats: {} };
      for (const row of source.prepare('SELECT setting_key,value_json FROM global_settings').all()) state.settings[row.setting_key] = JSON.parse(row.value_json);
      for (const row of source.prepare('SELECT group_jid,setting_key,value_json FROM group_settings ORDER BY group_jid').all()) {
        state.chats[row.group_jid] ||= {};
        const value = JSON.parse(row.value_json);
        if (row.setting_key === '__value__') state.chats[row.group_jid] = value;
        else state.chats[row.group_jid][row.setting_key] = value;
      }
      for (const row of source.prepare('SELECT state_key,value_json FROM app_state').all()) state[row.state_key] = JSON.parse(row.value_json);
      if (await get('settings:all') === undefined) {
        await set('settings:all', state);
        importedSettings = true;
      }
    }
    if (tables.has('persistent_kv')) {
      for (const row of source.prepare('SELECT key,value_json FROM persistent_kv').all()) {
        if (await get(row.key) === undefined) {
          await set(row.key, JSON.parse(row.value_json));
          importedKeys++;
        }
      }
    }
    await set(marker, { completed_at: new Date().toISOString(), source: sourcePath, importedSettings, importedKeys });
  } finally {
    source.close();
  }
  console.log('[KANGO-DB] Migrated SQLite application state to shared ' + type + ' backend (settings=' + importedSettings + ', keys=' + importedKeys + ').');
  return { importedSettings, importedKeys };
}

function normalizeType(type = TYPE) {
  const aliases = { postgresql: 'postgres', mariadb: 'mysql', mongo: 'mongodb', file: 'none' };
  const value = aliases[type] || type;
  if (!['sqlite','postgres','mysql','mongodb','redis','supabase','none'].includes(value)) throw new Error('[KANGO-DB] Unsupported DB_TYPE: ' + type);
  return value;
}
function selectedType() {
  const type = normalizeType();
  const cloudHost = Boolean(process.env.RENDER || process.env.RENDER_SERVICE_ID || process.env.RAILWAY_PROJECT_ID || process.env.RAILWAY_SERVICE_ID || process.env.RAILWAY_ENVIRONMENT || process.env.DYNO || process.env.HEROKU_APP_NAME);
  if (cloudHost && type === 'sqlite') {
    throw new Error('[KANGO-DB] Cloud hosting detected. Use DB_TYPE=postgres with DATABASE_URL (or another shared backend). SQLite is not safe on ephemeral hosts.');
  }
  if (cloudHost && type === 'none') {
    console.warn('[KANGO-DB] DB_TYPE=none uses local files. Data may be lost when this host restarts or replaces its instance.');
  }
  return type;
}
async function init() {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    const type = selectedType();
    if (type === 'sqlite') { getSqliteClient(); return; }
    if (type === 'none') { migrateSqliteStateToFileFallback(); return; }
    if (type === 'postgres' || type === 'mysql' || type === 'supabase') {
      const { Sequelize, DataTypes } = require('sequelize');
      const url = config.database.url;
      const requiredVariable = type === 'supabase' ? 'SUPABASE_DB_URL' : 'DATABASE_URL';
      if (!url) throw new Error('[KANGO-DB] ' + requiredVariable + ' is required for ' + type + '.');
      client = new Sequelize(url, { dialect: type === 'mysql' ? 'mysql' : 'postgres', logging: false, pool: { max: 5, min: 0, idle: 10000 }, dialectOptions: type === 'mysql' ? undefined : { ssl: { require: true, rejectUnauthorized: false } } });
      model = client.define('KangoKV', { key: { type: DataTypes.STRING(512), primaryKey: true }, value: { type: DataTypes.TEXT('long'), allowNull: false } }, { tableName: PREFIX + '_kv', timestamps: true });
      await client.authenticate(); await model.sync();
    } else if (type === 'mongodb') {
      const mongoose = require('mongoose');
      const uri = config.database.url;
      if (!uri) throw new Error('[KANGO-DB] MONGO_URI is required for mongodb.');
      await mongoose.connect(uri);
      client = mongoose.connection;
      const schema = new mongoose.Schema({ _id: String, value: mongoose.Schema.Types.Mixed }, { collection: PREFIX + '_kv', versionKey: false });
      model = mongoose.models.KangoKV || mongoose.model('KangoKV', schema);
    } else if (type === 'redis') {
      const Redis = require('ioredis');
      const uri = config.database.url;
      if (!uri) throw new Error('[KANGO-DB] REDIS_URL is required for redis.');
      client = new Redis(uri, { maxRetriesPerRequest: 3, lazyConnect: true }); await client.connect(); await client.ping();
    }
    console.log('[KANGO-DB] Connected shared ' + type + ' backend.');
  })().catch(error => { initPromise = null; throw error; });
  return initPromise;
}
async function get(key) {
  await init(); const type = selectedType();
  if (type === 'none') { const f = path.resolve(config.database.fileDbPath); try { const d = JSON.parse(fs.readFileSync(f,'utf8')); return d[key]; } catch (e) { if (e.code === 'ENOENT') return undefined; throw e; } }
  if (type === 'sqlite') { const row = getSqliteClient().prepare('SELECT value_json FROM persistent_kv WHERE key=?').get(String(key)); return row ? JSON.parse(row.value_json) : undefined; }
  if (type === 'redis') { const v = await client.get(PREFIX + ':' + key); return v == null ? undefined : JSON.parse(v); }
  const row = type === 'mongodb' ? await model.findById(key).lean() : await model.findByPk(key);
  return row ? (type === 'mongodb' ? row.value : JSON.parse(row.value)) : undefined;
}
async function set(key, value) {
  await init(); const type = selectedType();
  if (type === 'none') { const f = path.resolve(config.database.fileDbPath); fs.mkdirSync(path.dirname(f),{recursive:true,mode:0o700}); let d={}; try{d=JSON.parse(fs.readFileSync(f,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;} d[key]=value; const tmp=f+'.tmp'; fs.writeFileSync(tmp,JSON.stringify(d,null,2),{mode:0o600}); fs.renameSync(tmp,f); return; }
  if (type === 'sqlite') { const json = JSON.stringify(value); if (json === undefined) throw new TypeError('[KANGO-DB] Cannot store undefined.'); getSqliteClient().prepare('INSERT INTO persistent_kv(key,value_json,updated_at) VALUES(?,?,CURRENT_TIMESTAMP) ON CONFLICT(key) DO UPDATE SET value_json=excluded.value_json,updated_at=CURRENT_TIMESTAMP').run(String(key), json); return; }
  if (type === 'redis') return client.set(PREFIX + ':' + key, JSON.stringify(value));
  if (type === 'mongodb') return model.updateOne({ _id:key }, { $set:{ value } }, { upsert:true });
  return model.upsert({ key, value: JSON.stringify(value) });
}
async function del(key) {
  await init(); const type = selectedType();
  if (type === 'none') { const f=path.resolve(config.database.fileDbPath); let d={}; try{d=JSON.parse(fs.readFileSync(f,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;} delete d[key]; fs.writeFileSync(f+'.tmp',JSON.stringify(d,null,2),{mode:0o600}); fs.renameSync(f+'.tmp',f); return; }
  if (type === 'sqlite') return getSqliteClient().prepare('DELETE FROM persistent_kv WHERE key=?').run(String(key));
  if (type === 'redis') return client.del(PREFIX + ':' + key);
  if (type === 'mongodb') return model.deleteOne({ _id:key });
  if (type !== 'sqlite') return model.destroy({ where:{ key } });
}
async function close() { if (sqliteClient) { sqliteClient.close(); sqliteClient = null; } if (client && client.close) { const c=client; client=null; await c.close(); } else if (client && client.quit) { const c=client; client=null; await c.quit(); } initPromise=null; }
module.exports = { TYPE, selectedType, init, get, set, del, close, migrateSqliteStateToShared };
