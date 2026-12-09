'use strict';
const fs = require('fs');
const path = require('path');
const { DatabaseSync, backup } = require('node:sqlite');
const { BufferJSON, proto, useMultiFileAuthState, initAuthCreds } = require('@whiskeysockets/baileys');
const sharedStore = require('./database');
const config = require('../settings');

let database;
let databasePath;
const openSessions = new Map();

function resolveDatabasePath() {
    return path.resolve(process.cwd(), config.database.sqlitePath);
}

function getDatabase() {
    const requestedType = config.database.type;
    if (requestedType !== 'sqlite') {
        throw new Error('[KANGO-AUTH] Unsupported DB_TYPE="' + requestedType + '". Set DB_TYPE=sqlite for this build.');
    }
    const target = resolveDatabasePath();
    if (database && databasePath === target) return database;
    if (database) database.close();
    fs.mkdirSync(path.dirname(target), { recursive: true, mode: 0o700 });
    try { fs.chmodSync(path.dirname(target), 0o700); } catch (_) {}
    database = new DatabaseSync(target);
    try { fs.chmodSync(target, 0o600); } catch (_) {}
    databasePath = target;
    database.exec(
        'PRAGMA journal_mode=WAL;' +
        'PRAGMA synchronous=NORMAL;' +
        'PRAGMA foreign_keys=ON;' +
        'PRAGMA busy_timeout=5000;' +
        'CREATE TABLE IF NOT EXISTS auth_creds (session_id TEXT PRIMARY KEY, data TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);' +
        'CREATE TABLE IF NOT EXISTS auth_keys (session_id TEXT NOT NULL, type TEXT NOT NULL, key_id TEXT NOT NULL, data TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(session_id,type,key_id));' +
        'CREATE TABLE IF NOT EXISTS auth_key_tombstones (session_id TEXT NOT NULL, type TEXT NOT NULL, key_id TEXT NOT NULL, deleted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(session_id,type,key_id));' +
        'CREATE INDEX IF NOT EXISTS idx_auth_keys_session_type ON auth_keys(session_id,type);' +
        'CREATE TABLE IF NOT EXISTS auth_backups (id INTEGER PRIMARY KEY AUTOINCREMENT, file_path TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, size_bytes INTEGER);'
    );
    console.log('[KANGO-AUTH] SQLite ready: ' + target);
    return database;
}

function flushAuthMirror() { return Promise.resolve(); }

function encode(value) { return JSON.stringify(value, BufferJSON.replacer); }
function decode(value) { return JSON.parse(value, BufferJSON.reviver); }

async function hasAuthCredentials(sessionId = 'main', sessionDir) {
    const id = String(sessionId || 'main');
    const type = sharedStore.selectedType();
    if (type === 'sqlite') return !!getDatabase().prepare('SELECT 1 AS found FROM auth_creds WHERE session_id=?').get(id);
    if (type === 'none') {
        if (sessionDir && fs.existsSync(path.join(sessionDir, 'creds.json'))) return true;
        if (await sharedStore.get('auth:sqlite-file-exported:' + id)) return false;
        const sourcePath = resolveDatabasePath();
        if (!fs.existsSync(sourcePath)) return false;
        let source;
        try { source = new DatabaseSync(sourcePath, { readOnly: true }); }
        catch (_) { return false; }
        try {
            const tables = new Set(source.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(row => row.name));
            return tables.has('auth_creds') && !!source.prepare('SELECT 1 AS found FROM auth_creds WHERE session_id=?').get(id);
        } catch (_) { return false; }
        finally { source.close(); }
    }
    return !!(await sharedStore.get('auth:' + id + ':creds'));
}

async function importAuthCredentials(buffer, sessionId = 'main', sessionDir) {
    const id = String(sessionId || 'main');
    const raw = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);
    const creds = JSON.parse(raw.toString('utf8'), BufferJSON.reviver);
    const type = sharedStore.selectedType();
    if (type === 'sqlite') {
        getDatabase().prepare('INSERT INTO auth_creds(session_id,data,updated_at) VALUES(?,?,CURRENT_TIMESTAMP) ON CONFLICT(session_id) DO UPDATE SET data=excluded.data,updated_at=CURRENT_TIMESTAMP').run(id, encode(creds));
    } else if (type === 'none') {
        if (!sessionDir) throw new Error('[KANGO-AUTH] sessionDir is required for DB_TYPE=none.');
        await fs.promises.mkdir(sessionDir, { recursive: true, mode: 0o700 });
        await fs.promises.writeFile(path.join(sessionDir, 'creds.json'), raw, { mode: 0o600 });
        await sharedStore.set('auth:sqlite-file-exported:' + id, true);
    } else {
        await sharedStore.set('auth:' + id + ':creds', encode(creds));
    }
    openSessions.delete(id);
    return true;
}

async function exportAuthCredentials(sessionId = 'main', sessionDir) {
    const id = String(sessionId || 'main');
    const type = sharedStore.selectedType();
    if (type === 'sqlite') {
        const row = getDatabase().prepare('SELECT data FROM auth_creds WHERE session_id=?').get(id);
        if (!row) throw new Error('[KANGO-AUTH] No saved credentials exist for this session.');
        return Buffer.from(JSON.stringify(decode(row.data), BufferJSON.replacer, 2));
    }
    if (type === 'none') {
        const file = path.join(sessionDir || './session', 'creds.json');
        if (!fs.existsSync(file)) throw new Error('[KANGO-AUTH] No file-based credentials exist for this session.');
        return fs.promises.readFile(file);
    }
    const stored = await sharedStore.get('auth:' + id + ':creds');
    if (!stored) throw new Error('[KANGO-AUTH] No saved credentials exist for this session.');
    return Buffer.from(JSON.stringify(decode(stored), BufferJSON.replacer, 2));
}

function getAuthDbHealth() {
    if (sharedStore.selectedType() !== 'sqlite') return { backend: sharedStore.selectedType(), status: 'configured' };
    const db = getDatabase();
    const integrity = db.prepare('PRAGMA quick_check').get();
    return {
        backend: 'sqlite',
        path: databasePath,
        integrity: integrity.quick_check,
        sessions: db.prepare('SELECT COUNT(*) AS count FROM auth_creds').get().count,
        keys: db.prepare('SELECT COUNT(*) AS count FROM auth_keys').get().count,
        deletedKeys: db.prepare('SELECT COUNT(*) AS count FROM auth_key_tombstones').get().count,
        journalMode: db.prepare('PRAGMA journal_mode').get().journal_mode
    };
}

async function getAuthState(sessionDir, sessionId = 'main') {
    const id = String(sessionId || 'main');
    if (sharedStore.selectedType() !== 'sqlite') return getSharedAuthState(sessionDir, id);
    if (openSessions.has(id)) return openSessions.get(id);

    const db = getDatabase();
    const credsRow = db.prepare('SELECT data FROM auth_creds WHERE session_id=?').get(id);
    let fileAuth = null;
    let creds;
    if (credsRow) {
        creds = decode(credsRow.data);
    } else {
        if (fs.existsSync(path.join(sessionDir, 'creds.json'))) {
            fileAuth = await useMultiFileAuthState(sessionDir);
            creds = fileAuth.state.creds;
            console.log('[KANGO-AUTH] Imported legacy file credentials into SQLite.');
        } else {
            creds = initAuthCreds();
            console.log('[KANGO-AUTH] Initialized fresh credentials directly in SQLite.');
        }
        db.prepare('INSERT INTO auth_creds(session_id,data,updated_at) VALUES(?,?,CURRENT_TIMESTAMP) ON CONFLICT(session_id) DO NOTHING')
            .run(id, encode(creds));
    }

    const selectKey = db.prepare('SELECT data FROM auth_keys WHERE session_id=? AND type=? AND key_id=?');
    const upsertKey = db.prepare('INSERT INTO auth_keys(session_id,type,key_id,data,updated_at) VALUES(?,?,?, ?,CURRENT_TIMESTAMP) ON CONFLICT(session_id,type,key_id) DO UPDATE SET data=excluded.data,updated_at=CURRENT_TIMESTAMP WHERE auth_keys.data IS NOT excluded.data');
    const deleteKey = db.prepare('DELETE FROM auth_keys WHERE session_id=? AND type=? AND key_id=?');
    const selectTombstone = db.prepare('SELECT 1 AS deleted FROM auth_key_tombstones WHERE session_id=? AND type=? AND key_id=?');
    const insertTombstone = db.prepare('INSERT INTO auth_key_tombstones(session_id,type,key_id) VALUES(?,?,?) ON CONFLICT(session_id,type,key_id) DO NOTHING');
    const deleteTombstone = db.prepare('DELETE FROM auth_key_tombstones WHERE session_id=? AND type=? AND key_id=?');

    const keys = {
        get: async (type, ids) => {
            const result = {};
            const missing = [];
            for (const keyId of ids) {
                const row = selectKey.get(id, type, keyId);
                if (row) {
                    let value = decode(row.data);
                    if (type === 'app-state-sync-key' && value) value = proto.Message.AppStateSyncKeyData.fromObject(value);
                    result[keyId] = value;
                } else if (!selectTombstone.get(id, type, keyId)) missing.push(keyId);
            }
            // Read legacy session files only during first-time credential import.
            if (missing.length && fileAuth) {
                const legacy = await fileAuth.state.keys.get(type, missing);
                const imported = {};
                for (const keyId of missing) {
                    const value = legacy[keyId];
                    if (value !== undefined && value !== null) {
                        result[keyId] = value;
                        imported[keyId] = value;
                    }
                }
                if (Object.keys(imported).length) {
                    db.exec('BEGIN IMMEDIATE');
                    try {
                        for (const [keyId, value] of Object.entries(imported)) upsertKey.run(id, type, keyId, encode(value));
                        db.exec('COMMIT');
                    } catch (error) {
                        try { db.exec('ROLLBACK'); } catch (_) {}
                        throw error;
                    }
                }
            }
            return result;
        },
        set: async (data) => {
            db.exec('BEGIN IMMEDIATE');
            try {
                for (const [type, values] of Object.entries(data || {})) {
                    for (const [keyId, value] of Object.entries(values || {})) {
                        if (value === null || typeof value === 'undefined') {
                            deleteKey.run(id, type, keyId);
                            insertTombstone.run(id, type, keyId);
                        } else {
                            upsertKey.run(id, type, keyId, encode(value));
                            deleteTombstone.run(id, type, keyId);
                        }
                    }
                }
                db.exec('COMMIT');
            } catch (error) {
                try { db.exec('ROLLBACK'); } catch (_) {}
                throw error;
            }
        },
        clear: async () => {
            db.prepare('DELETE FROM auth_keys WHERE session_id=?').run(id);
            db.prepare('DELETE FROM auth_key_tombstones WHERE session_id=?').run(id);
        }
    };

    const saveCreds = async () => {
        db.prepare('INSERT INTO auth_creds(session_id,data,updated_at) VALUES(?,?,CURRENT_TIMESTAMP) ON CONFLICT(session_id) DO UPDATE SET data=excluded.data,updated_at=CURRENT_TIMESTAMP')
            .run(id, encode(creds));
    };

    const result = { state: { creds, keys }, saveCreds, sessionId: id, backend: 'sqlite' };
    openSessions.set(id, result);
    console.log('[KANGO-AUTH] Session "' + id + '" loaded from SQLite (filesystem auth mirror disabled).');
    return result;
}

async function getSharedAuthState(sessionDir, id) {
    if (openSessions.has(id)) return openSessions.get(id);
    const type = sharedStore.selectedType();

    if (type === 'none') {
        const fileAuth = await useMultiFileAuthState(sessionDir);
        const migrationKey = 'auth:sqlite-file-exported:' + id;
        const alreadyExported = await sharedStore.get(migrationKey);
        const sourcePath = resolveDatabasePath();

        if (!alreadyExported && fs.existsSync(sourcePath)) {
            let source;
            try {
                source = new DatabaseSync(sourcePath, { readOnly: true });
                const tables = new Set(source.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(row => row.name));
                if (tables.has('auth_creds') && tables.has('auth_keys')) {
                    const credsRow = source.prepare('SELECT data FROM auth_creds WHERE session_id=?').get(id);
                    if (credsRow) {
                        Object.assign(fileAuth.state.creds, decode(credsRow.data));
                        await fileAuth.saveCreds();
                    }
                    const groupedKeys = {};
                    for (const row of source.prepare('SELECT type,key_id,data FROM auth_keys WHERE session_id=?').all(id)) {
                        let value = decode(row.data);
                        if (row.type === 'app-state-sync-key' && value) value = proto.Message.AppStateSyncKeyData.fromObject(value);
                        groupedKeys[row.type] ||= {};
                        groupedKeys[row.type][row.key_id] = value;
                    }
                    if (Object.keys(groupedKeys).length) await fileAuth.state.keys.set(groupedKeys);
                    await sharedStore.set(migrationKey, true);
                    console.log('[KANGO-AUTH] Exported SQLite credentials and ' + Object.values(groupedKeys).reduce((n, group) => n + Object.keys(group).length, 0) + ' keys to DB_TYPE=none file storage.');
                }
            } catch (error) {
                console.warn('[KANGO-AUTH] SQLite-to-file auth migration skipped; existing file session will be used:', error.message);
            } finally {
                if (source) source.close();
            }
        }

        const result = { state: fileAuth.state, saveCreds: fileAuth.saveCreds, sessionId: id, backend: 'none' };
        openSessions.set(id, result);
        console.log('[KANGO-AUTH] Session "' + id + '" loaded from Baileys file storage.');
        return result;
    }

    await sharedStore.init();
    await sharedStore.migrateSqliteStateToShared();
    const credsKey = 'auth:' + id + ':creds';
    const keysKey = 'auth:' + id + ':keys';
    let fileAuth = null;
    let storedCreds = await sharedStore.get(credsKey);
    const authMigrationMarker = 'migration:sqlite-auth-exported:' + id;
    if (!(await sharedStore.get(authMigrationMarker))) {
        const sourcePath = resolveDatabasePath();
        if (fs.existsSync(sourcePath)) {
            let source;
            try {
                source = new DatabaseSync(sourcePath, { readOnly: true });
                const tables = new Set(source.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(row => row.name));
                if (tables.has('auth_creds') && tables.has('auth_keys')) {
                    const credsRow = source.prepare('SELECT data FROM auth_creds WHERE session_id=?').get(id);
                    if (credsRow) {
                        if (!storedCreds) {
                            await sharedStore.set(credsKey, credsRow.data);
                            storedCreds = credsRow.data;
                        }
                        const grouped = await sharedStore.get(keysKey) || {};
                        let importedKeys = 0;
                        for (const row of source.prepare('SELECT type,key_id,data FROM auth_keys WHERE session_id=?').all(id)) {
                            const key = row.type + ':' + row.key_id;
                            if (!Object.prototype.hasOwnProperty.call(grouped, key)) {
                                grouped[key] = row.data;
                                importedKeys++;
                            }
                        }
                        if (tables.has('auth_key_tombstones')) {
                            for (const row of source.prepare('SELECT type,key_id FROM auth_key_tombstones WHERE session_id=?').all(id)) {
                                const key = row.type + ':' + row.key_id;
                                if (!Object.prototype.hasOwnProperty.call(grouped, key)) {
                                    grouped[key] = null;
                                    importedKeys++;
                                }
                            }
                        }
                        await sharedStore.set(keysKey, grouped);
                        await sharedStore.set(authMigrationMarker, { completed_at: new Date().toISOString(), keys: Object.keys(grouped).length });
                        console.log('[KANGO-AUTH] Migrated existing SQLite credentials and ' + importedKeys + ' missing key record(s) to shared ' + type + ' storage.');
                    }
                }
            } finally {
                if (source) source.close();
            }
        }
    }
    let creds;
    if (storedCreds) {
        creds = decode(storedCreds);
    } else {
        if (fs.existsSync(path.join(sessionDir, 'creds.json'))) {
            fileAuth = await useMultiFileAuthState(sessionDir);
            creds = fileAuth.state.creds;
            console.log('[KANGO-AUTH] Imported legacy file credentials into ' + type + '.');
        } else {
            creds = initAuthCreds();
            console.log('[KANGO-AUTH] Initialized fresh credentials directly in ' + type + '.');
        }
        await sharedStore.set(credsKey, encode(creds));
    }
    const keys = {
        get: async (keyType, ids) => {
            const all = await sharedStore.get(keysKey) || {};
            const result = {};
            const missing = [];
            for (const keyId of ids) {
                const k = keyType + ':' + keyId;
                if (Object.prototype.hasOwnProperty.call(all, k)) {
                    if (all[k] === null) continue;
                    let value = decode(all[k]);
                    if (keyType === 'app-state-sync-key' && value) value = proto.Message.AppStateSyncKeyData.fromObject(value);
                    result[keyId] = value;
                } else missing.push(keyId);
            }
            if (missing.length && fileAuth) {
                const legacy = await fileAuth.state.keys.get(keyType, missing);
                let changed = false;
                for (const keyId of missing) if (legacy[keyId] !== undefined && legacy[keyId] !== null) {
                    result[keyId] = legacy[keyId];
                    all[keyType + ':' + keyId] = encode(legacy[keyId]);
                    changed = true;
                }
                if (changed) await sharedStore.set(keysKey, all);
            }
            return result;
        },
        set: async data => {
            const all = await sharedStore.get(keysKey) || {};
            for (const [keyType, values] of Object.entries(data || {})) for (const [keyId, value] of Object.entries(values || {})) {
                const k = keyType + ':' + keyId;
                if (value === null || typeof value === 'undefined') all[k] = null;
                else all[k] = encode(value);
            }
            await sharedStore.set(keysKey, all);
        },
        clear: async () => sharedStore.del(keysKey)
    };
    const saveCreds = async () => { await sharedStore.set(credsKey, encode(creds)); };
    const result = { state: { creds, keys }, saveCreds, sessionId: id, backend: type };
    openSessions.set(id, result);
    console.log('[KANGO-AUTH] Session "' + id + '" loaded from shared ' + type + ' backend (filesystem mirror disabled).');
    return result;
}

async function deleteAuthSession(sessionId = 'main', sessionDir) {
    const id = String(sessionId || 'main');
    const type = sharedStore.selectedType();
    if (type === 'sqlite') {
        const db = getDatabase();
        db.exec('BEGIN IMMEDIATE');
        try {
            db.prepare('DELETE FROM auth_creds WHERE session_id=?').run(id);
            db.prepare('DELETE FROM auth_keys WHERE session_id=?').run(id);
            db.prepare('DELETE FROM auth_key_tombstones WHERE session_id=?').run(id);
            db.exec('COMMIT');
        } catch (error) {
            try { db.exec('ROLLBACK'); } catch (_) {}
            throw error;
        }
    } else {
        await sharedStore.del('auth:' + id + ':creds');
        await sharedStore.del('auth:' + id + ':keys');
        if (type === 'none') await sharedStore.set('auth:sqlite-file-exported:' + id, true);
    }
    // Remove legacy file credentials so they cannot be re-imported after logout.
    if (sessionDir && fs.existsSync(sessionDir)) await fs.promises.rm(sessionDir, { recursive: true, force: true });
    openSessions.delete(id);
    console.log('[KANGO-AUTH] Session "' + id + '" cleared from ' + type + ' storage.');
}

function verifyAuthBackup(backupPath) {
    const candidate = new DatabaseSync(backupPath, { readOnly: true });
    try {
        const integrity = candidate.prepare('PRAGMA quick_check').get().quick_check;
        const credentials = candidate.prepare('SELECT COUNT(*) AS count FROM auth_creds').get().count;
        const keys = candidate.prepare('SELECT COUNT(*) AS count FROM auth_keys').get().count;
        if (integrity !== 'ok') throw new Error('SQLite backup integrity check failed: ' + integrity);
        if (!credentials) throw new Error('SQLite backup contains no authentication credentials.');
        return { integrity, credentials, keys };
    } finally {
        candidate.close();
        try { fs.rmSync(backupPath + '-wal', { force: true }); } catch (_) {}
        try { fs.rmSync(backupPath + '-shm', { force: true }); } catch (_) {}
        try { fs.rmSync(backupPath + '-journal', { force: true }); } catch (_) {}
    }
}

async function backupAuthDatabase() {
    const db = getDatabase();
    const backupDir = path.join(path.dirname(databasePath), 'backups');
    await fs.promises.mkdir(backupDir, { recursive: true, mode: 0o700 });
    try { await fs.promises.chmod(backupDir, 0o700); } catch (_) {}
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupPath = path.join(backupDir, 'kango-auth-' + stamp + '.sqlite');
    await backup(db, backupPath);
    await fs.promises.chmod(backupPath, 0o600);
    let verification;
    try { verification = verifyAuthBackup(backupPath); }
    catch (error) { await fs.promises.rm(backupPath, { force: true }); throw error; }
    console.log('[KANGO-AUTH] Backup validation passed: ' + JSON.stringify(verification));
    const stat = await fs.promises.stat(backupPath);
    db.prepare('INSERT INTO auth_backups(file_path,size_bytes) VALUES(?,?)').run(backupPath, stat.size);
    const matching = (await fs.promises.readdir(backupDir)).filter(name => /^kango-auth-.*\.sqlite$/.test(name)).sort();
    for (const old of matching.slice(0, Math.max(0, matching.length - 7))) {
        await fs.promises.rm(path.join(backupDir, old), { force: true });
    }
    console.log('[KANGO-AUTH] Database backup completed: ' + backupPath);
    return backupPath;
}

async function restoreAuthDatabase(backupPath) {
    const source = path.resolve(backupPath);
    if (!fs.existsSync(source)) throw new Error('Auth database backup not found: ' + source);
    const verification = verifyAuthBackup(source);
    const target = resolveDatabasePath();
    if (database) closeAuthDb();
    await fs.promises.mkdir(path.dirname(target), { recursive: true, mode: 0o700 });
    const temporary = target + '.restore.tmp';
    await fs.promises.copyFile(source, temporary);
    await fs.promises.chmod(temporary, 0o600);
    await fs.promises.rename(temporary, target);
    await fs.promises.rm(target + '-wal', { force: true });
    await fs.promises.rm(target + '-shm', { force: true });
    openSessions.clear();
    database = null;
    databasePath = null;
    console.log('[KANGO-AUTH] Database restored from validated backup: ' + source);
    return { ...verification, health: getAuthDbHealth() };
}

function startAuthBackupScheduler() {
    if (sharedStore.selectedType() !== 'sqlite') return () => {};
    let timer;
    const schedule = () => {
        const now = new Date();
        const next = new Date(now);
        next.setUTCHours(3, 0, 0, 0);
        if (next <= now) next.setUTCDate(next.getUTCDate() + 1);
        timer = setTimeout(async () => {
            try { await backupAuthDatabase(); }
            catch (error) { console.error('[KANGO-AUTH] Scheduled backup failed: ' + error.message); }
            schedule();
        }, next.getTime() - now.getTime());
        timer.unref?.();
    };
    schedule();
    return () => clearTimeout(timer);
}

async function closeAuthDb() {
    if (sharedStore.selectedType() !== 'sqlite') { await sharedStore.close(); openSessions.clear(); return; }
    if (database) {
        database.close();
        database = null;
        databasePath = null;
    }
}

module.exports = { getAuthState, deleteAuthSession, getAuthDbHealth, backupAuthDatabase, verifyAuthBackup, restoreAuthDatabase, startAuthBackupScheduler, flushAuthMirror, closeAuthDb, hasAuthCredentials, importAuthCredentials, exportAuthCredentials };
