'use strict';

const fs = require('fs');
const path = require('path');
const sharedStore = require('./database');
const config = require('../settings');
const { DatabaseSync } = require('node:sqlite');

/**
 * SQLite-backed Low-style adapter for KANGO-XMD application state.
 *
 * WhatsApp authentication remains in data/kango-auth.db and is never opened
 * or modified by this adapter. This database stores bot settings, per-group
 * protection switches, sudo/ignore lists, scheduled statuses, and other
 * non-authentication application state.
 */
class SQLiteSettingsFile {
  constructor(filename) {
    this.filename = path.resolve(filename);
    this.database = null;
  }

  getDatabase() {
    if (this.database) return this.database;

    fs.mkdirSync(path.dirname(this.filename), { recursive: true, mode: 0o700 });
    try { fs.chmodSync(path.dirname(this.filename), 0o700); } catch (_) {}

    const db = new DatabaseSync(this.filename);
    try { fs.chmodSync(this.filename, 0o600); } catch (_) {}

    db.exec(
      'PRAGMA journal_mode=WAL;' +
      'PRAGMA synchronous=NORMAL;' +
      'PRAGMA busy_timeout=5000;' +
      'PRAGMA foreign_keys=ON;' +
      'CREATE TABLE IF NOT EXISTS global_settings (' +
        'setting_key TEXT PRIMARY KEY,' +
        'value_json TEXT NOT NULL' +
      ');' +
      'CREATE TABLE IF NOT EXISTS group_settings (' +
        'group_jid TEXT NOT NULL,' +
        'setting_key TEXT NOT NULL,' +
        'value_json TEXT NOT NULL,' +
        'PRIMARY KEY(group_jid, setting_key)' +
      ');' +
      'CREATE INDEX IF NOT EXISTS idx_group_settings_jid ON group_settings(group_jid);' +
      'CREATE TABLE IF NOT EXISTS app_state (' +
        'state_key TEXT PRIMARY KEY,' +
        'value_json TEXT NOT NULL' +
      ');' +
      'CREATE TABLE IF NOT EXISTS settings_meta (' +
        'meta_key TEXT PRIMARY KEY,' +
        'meta_value TEXT NOT NULL' +
      ');' +
      "INSERT INTO settings_meta(meta_key, meta_value) VALUES('schema_version', '1') " +
        "ON CONFLICT(meta_key) DO NOTHING;"
    );

    this.database = db;
    console.log('[KANGO-SETTINGS] SQLite ready: ' + this.filename);
    return db;
  }

  async read() {
    if (sharedStore.selectedType() !== 'sqlite') {
      await sharedStore.migrateSqliteStateToShared();
      const saved = await sharedStore.get('settings:all');
      if (saved && typeof saved === 'object') return saved;
      return { settings: {}, chats: {} };
    }
    const db = this.getDatabase();
    const data = { settings: {}, chats: {} };

    for (const row of db.prepare('SELECT setting_key, value_json FROM global_settings').all()) {
      data.settings[row.setting_key] = JSON.parse(row.value_json);
    }

    for (const row of db.prepare(
      'SELECT group_jid, setting_key, value_json FROM group_settings ORDER BY group_jid'
    ).all()) {
      if (!data.chats[row.group_jid]) data.chats[row.group_jid] = {};
      const value = JSON.parse(row.value_json);
      if (row.setting_key === '__value__') data.chats[row.group_jid] = value;
      else data.chats[row.group_jid][row.setting_key] = value;
    }

    for (const row of db.prepare('SELECT state_key, value_json FROM app_state').all()) {
      data[row.state_key] = JSON.parse(row.value_json);
    }

    return data;
  }

  async write(data) {
    if (!data || typeof data !== 'object') return;
    if (sharedStore.selectedType() !== 'sqlite') {
      await sharedStore.set('settings:all', data);
      return;
    }
    const db = this.getDatabase();
    const insertGlobal = db.prepare(
      'INSERT INTO global_settings(setting_key, value_json) VALUES(?, ?)'
    );
    const insertGroup = db.prepare(
      'INSERT INTO group_settings(group_jid, setting_key, value_json) VALUES(?, ?, ?)'
    );
    const insertState = db.prepare(
      'INSERT INTO app_state(state_key, value_json) VALUES(?, ?)'
    );
    const encode = value => {
      const json = JSON.stringify(value === undefined ? null : value);
      return json === undefined ? 'null' : json;
    };

    db.exec('BEGIN IMMEDIATE');
    try {
      db.exec('DELETE FROM global_settings; DELETE FROM group_settings; DELETE FROM app_state;');

      for (const [key, value] of Object.entries(data.settings || {})) {
        insertGlobal.run(key, encode(value));
      }

      for (const [jid, groupData] of Object.entries(data.chats || {})) {
        if (groupData && typeof groupData === 'object' && !Array.isArray(groupData)) {
          for (const [key, value] of Object.entries(groupData)) {
            insertGroup.run(jid, key, encode(value));
          }
        } else {
          insertGroup.run(jid, '__value__', encode(groupData));
        }
      }

      for (const [key, value] of Object.entries(data)) {
        if (key === 'settings' || key === 'chats') continue;
        insertState.run(key, encode(value));
      }

      db.exec('COMMIT');
    } catch (error) {
      try { db.exec('ROLLBACK'); } catch (_) {}
      throw error;
    }

  }

  close() {
    if (sharedStore.selectedType() !== 'sqlite') return;
    if (!this.database) return;
    try { this.database.close(); } finally { this.database = null; }
  }
}

module.exports = { SQLiteSettingsFile };
