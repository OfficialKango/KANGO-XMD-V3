'use strict';

const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');
const { proto } = require('@whiskeysockets/baileys');
const sharedStore = require('../lib/database');
const config = require('../settings');

const DB_TYPE = config.database.type;
const USE_SHARED_BACKEND = !['sqlite', 'none'].includes(DB_TYPE);
const DB_PATH = path.resolve(config.database.messageSqlitePath);
const FILE_DB_PATH = path.resolve(config.database.fileMessageStorePath);
let fileStore = null;
let fileStoreDirty = false;
let fileStoreFlushTimer = null;
const SESSION_ID = 'main';
const RETENTION_SECONDS = 7 * 24 * 60 * 60;

let db = null;
let insertStatement = null;
let selectByChatStatement = null;
let selectByIdStatement = null;
let selectByReferenceStatement = null;
let selectRecentMessagesStatement = null;
let deleteReferencesStatement = null;
let insertReferenceStatement = null;
let cleanupStatement = null;
let cleanupReferencesStatement = null;
let cleanupTimer = null;
let mutationQueue = Promise.resolve();
const SHARED_INDEX_KEY = 'vv:message-index:' + SESSION_ID;
function serializeMutation(task) {
  const next = mutationQueue.then(task, task);
  mutationQueue = next.catch(() => {});
  return next;
}
function sharedMessageKey(id) { return 'vv:message:' + SESSION_ID + ':' + String(id); }
function sharedReferenceKey(id) { return 'vv:reference:' + SESSION_ID + ':' + String(id); }


function loadFileStore() {
  if (fileStore) return fileStore;
  try {
    const raw = fs.readFileSync(FILE_DB_PATH, 'utf8');
    const parsed = raw.trim() ? JSON.parse(raw) : {};
    fileStore = {
      messages: parsed.messages && typeof parsed.messages === 'object' ? parsed.messages : {},
      references: parsed.references && typeof parsed.references === 'object' ? parsed.references : {},
      __sqlite_exported__: parsed.__sqlite_exported__ === true,
    };
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    fileStore = { messages: {}, references: {}, __sqlite_exported__: false };
  }
  return fileStore;
}

function flushFileStore() {
  if (!fileStore || !fileStoreDirty) return;
  fs.mkdirSync(path.dirname(FILE_DB_PATH), { recursive: true, mode: 0o700 });
  const temporary = FILE_DB_PATH + '.tmp';
  fs.writeFileSync(temporary, JSON.stringify(fileStore), { mode: 0o600 });
  fs.renameSync(temporary, FILE_DB_PATH);
  fileStoreDirty = false;
}

function scheduleFileStoreFlush() {
  fileStoreDirty = true;
  if (fileStoreFlushTimer) clearTimeout(fileStoreFlushTimer);
  fileStoreFlushTimer = setTimeout(() => {
    fileStoreFlushTimer = null;
    try { flushFileStore(); }
    catch (error) { console.error('[KANGO-VV-STORE] File fallback flush failed:', error.message); }
  }, 300);
  fileStoreFlushTimer.unref?.();
}

function removeFileMessageReferences(messageId) {
  for (const [referencedId, ids] of Object.entries(fileStore.references)) {
    delete ids[messageId];
    if (!Object.keys(ids).length) delete fileStore.references[referencedId];
  }
}

function migrateSqliteMessagesToFileFallback() {
  if (fileStore.__sqlite_exported__ || !fs.existsSync(DB_PATH)) return;
  let source;
  try { source = new DatabaseSync(DB_PATH, { readOnly: true }); }
  catch (error) { console.warn('[KANGO-VV-STORE] Could not read SQLite source for file fallback:', error.message); return; }
  try {
    const tables = new Set(source.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(row => row.name));
    if (!tables.has('stored_messages') || !tables.has('stored_message_references')) return;
    for (const row of source.prepare('SELECT session_id,message_id,remote_jid,message_timestamp,message_data,saved_at FROM stored_messages WHERE session_id=?').all(SESSION_ID)) {
      const current = fileStore.messages[row.message_id];
      if (!current || Number(current.saved_at) <= Number(row.saved_at)) {
        fileStore.messages[row.message_id] = {
          remote_jid: row.remote_jid,
          message_timestamp: row.message_timestamp,
          message_data: Buffer.from(row.message_data).toString('base64'),
          saved_at: Number(row.saved_at),
        };
      }
    }
    for (const row of source.prepare('SELECT session_id,referenced_message_id,message_id,saved_at FROM stored_message_references WHERE session_id=?').all(SESSION_ID)) {
      fileStore.references[row.referenced_message_id] ||= {};
      fileStore.references[row.referenced_message_id][row.message_id] = Number(row.saved_at);
    }
    fileStore.__sqlite_exported__ = true;
    fileStoreDirty = true;
    flushFileStore();
    console.log('[KANGO-VV-STORE] Exported current SQLite messages to DB_TYPE=none file fallback.');
  } catch (error) {
    console.warn('[KANGO-VV-STORE] SQLite-to-file fallback migration skipped:', error.message);
  } finally {
    source.close();
  }
}

async function init() {
  if (USE_SHARED_BACKEND) {
    await sharedStore.init();
    await migrateSqliteMessagesToShared();
    await cleanup();
    if (!cleanupTimer) {
      cleanupTimer = setInterval(() => { void cleanup().catch(error => console.error('[KANGO-VV-STORE] Shared cleanup failed:', error.message)); }, 6 * 60 * 60 * 1000);
      cleanupTimer.unref?.();
    }
    console.log('[KANGO-VV-STORE] Shared ' + DB_TYPE + ' original-message store ready (7-day retention).');
    return null;
  }
  if (DB_TYPE === 'none') {
    if (fileStore) return null;
    loadFileStore();
    migrateSqliteMessagesToFileFallback();
    await cleanup();
    if (!cleanupTimer) {
      cleanupTimer = setInterval(() => { void cleanup(); }, 6 * 60 * 60 * 1000);
      cleanupTimer.unref?.();
    }
    console.log('[KANGO-VV-STORE] File fallback original-message store ready (DB_TYPE=none).');
    return null;
  }
  if (db) return db;
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true, mode: 0o700 });
  db = new DatabaseSync(DB_PATH);
  try { fs.chmodSync(DB_PATH, 0o600); } catch (_) {}
  db.exec(
    'PRAGMA journal_mode=WAL;' +
    'PRAGMA synchronous=NORMAL;' +
    'PRAGMA busy_timeout=5000;' +
    'PRAGMA foreign_keys=ON;' +
    'CREATE TABLE IF NOT EXISTS stored_messages (session_id TEXT NOT NULL,message_id TEXT NOT NULL,remote_jid TEXT,message_timestamp INTEGER,message_data BLOB NOT NULL,saved_at INTEGER NOT NULL,PRIMARY KEY(session_id,message_id));' +
    'CREATE INDEX IF NOT EXISTS idx_stored_messages_chat ON stored_messages(session_id,remote_jid,saved_at);' +
    'CREATE INDEX IF NOT EXISTS idx_stored_messages_saved_at ON stored_messages(saved_at);' +
    'CREATE TABLE IF NOT EXISTS stored_message_references (session_id TEXT NOT NULL,referenced_message_id TEXT NOT NULL,message_id TEXT NOT NULL,saved_at INTEGER NOT NULL,PRIMARY KEY(session_id,referenced_message_id,message_id));' +
    'CREATE INDEX IF NOT EXISTS idx_stored_message_references_lookup ON stored_message_references(session_id,referenced_message_id,saved_at);'
  );
  insertStatement = db.prepare('INSERT INTO stored_messages(session_id,message_id,remote_jid,message_timestamp,message_data,saved_at) VALUES(?,?,?,?,?,?) ON CONFLICT(session_id,message_id) DO UPDATE SET remote_jid=excluded.remote_jid,message_timestamp=excluded.message_timestamp,message_data=excluded.message_data,saved_at=excluded.saved_at');
  selectByChatStatement = db.prepare('SELECT message_data FROM stored_messages WHERE session_id=? AND message_id=? AND remote_jid=? AND saved_at>=? LIMIT 1');
  selectByIdStatement = db.prepare('SELECT message_data FROM stored_messages WHERE session_id=? AND message_id=? AND saved_at>=? LIMIT 1');
  selectByReferenceStatement = db.prepare('SELECT message_id FROM stored_message_references WHERE session_id=? AND referenced_message_id=? AND saved_at>=? ORDER BY saved_at DESC');
  selectRecentMessagesStatement = db.prepare('SELECT message_id,message_data,saved_at FROM stored_messages WHERE session_id=? AND saved_at>=? ORDER BY saved_at DESC');
  deleteReferencesStatement = db.prepare('DELETE FROM stored_message_references WHERE session_id=? AND message_id=?');
  insertReferenceStatement = db.prepare('INSERT OR REPLACE INTO stored_message_references(session_id,referenced_message_id,message_id,saved_at) VALUES(?,?,?,?)');
  cleanupStatement = db.prepare('DELETE FROM stored_messages WHERE session_id=? AND saved_at<?');
  cleanupReferencesStatement = db.prepare('DELETE FROM stored_message_references WHERE session_id=? AND saved_at<?');
  await cleanup();
  if (!cleanupTimer) {
    cleanupTimer = setInterval(() => { void cleanup(); }, 6 * 60 * 60 * 1000);
    cleanupTimer.unref?.();
  }
  console.log('[KANGO-VV-STORE] SQLite original-message store ready (7-day retention).');
  return db;
}

async function cleanup() {
  const cutoff = Math.floor(Date.now() / 1000) - RETENTION_SECONDS;
  if (USE_SHARED_BACKEND) {
    return serializeMutation(async () => {
      const storedIndex = await sharedStore.get(SHARED_INDEX_KEY) || {};
      const ids = Array.isArray(storedIndex)
        ? Object.fromEntries(storedIndex.map(id => [String(id), 0]))
        : storedIndex;
      const keep = {};
      let removed = 0;
      for (const [id, indexedAt] of Object.entries(ids)) {
        if (Number(indexedAt) >= cutoff) { keep[id] = Number(indexedAt); continue; }
        const record = await sharedStore.get(sharedMessageKey(id));
        if (record && Number(record.saved_at) >= cutoff) { keep[id] = Number(record.saved_at); continue; }
        if (record) {
          await sharedStore.del(sharedMessageKey(id));
          for (const referenceId of record.references || []) {
            const refKey = sharedReferenceKey(referenceId);
            const refIds = await sharedStore.get(refKey) || [];
            const nextIds = refIds.filter(value => String(value) !== String(id));
            if (nextIds.length) await sharedStore.set(refKey, nextIds);
            else if (refIds.length) await sharedStore.del(refKey);
          }
          removed++;
        }
      }
      if (Object.keys(keep).length !== Object.keys(ids).length) await sharedStore.set(SHARED_INDEX_KEY, keep);
      return removed;
    });
  }
  if (DB_TYPE === 'none') {
    if (!fileStore) loadFileStore();
    let removed = 0;
    for (const [messageId, record] of Object.entries(fileStore.messages)) {
      if (Number(record.saved_at) < cutoff) { delete fileStore.messages[messageId]; removed++; }
    }
    if (removed) {
      for (const [referenceId, ids] of Object.entries(fileStore.references)) {
        for (const messageId of Object.keys(ids)) if (!fileStore.messages[messageId]) delete ids[messageId];
        if (!Object.keys(ids).length) delete fileStore.references[referenceId];
      }
      scheduleFileStoreFlush();
    }
    return removed;
  }
  if (!db) return 0;
  const removed = cleanupStatement.run(SESSION_ID, cutoff).changes;
  cleanupReferencesStatement.run(SESSION_ID, cutoff);
  return removed;
}

async function migrateSqliteMessagesToShared() {
  const marker = 'vv:sqlite-exported:' + SESSION_ID;
  if (await sharedStore.get(marker)) return;
  if (!fs.existsSync(DB_PATH)) {
    await sharedStore.set(marker, true);
    return;
  }
  let source;
  try { source = new DatabaseSync(DB_PATH, { readOnly: true }); }
  catch (error) { throw new Error('[KANGO-VV-STORE] Cannot open existing SQLite message database for shared-backend migration: ' + error.message); }
  try {
    const tables = new Set(source.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(row => row.name));
    if (!tables.has('stored_messages')) {
      await sharedStore.set(marker, true);
      return;
    }
    const refsByMessage = new Map();
    const refsByReference = new Map();
    if (tables.has('stored_message_references')) {
      for (const row of source.prepare('SELECT referenced_message_id,message_id,saved_at FROM stored_message_references WHERE session_id=?').all(SESSION_ID)) {
        const id = String(row.message_id);
        const ref = String(row.referenced_message_id);
        if (!refsByMessage.has(id)) refsByMessage.set(id, []);
        refsByMessage.get(id).push(ref);
        if (!refsByReference.has(ref)) refsByReference.set(ref, []);
        refsByReference.get(ref).push(id);
      }
    }
    const rows = source.prepare('SELECT message_id,remote_jid,message_timestamp,message_data,saved_at FROM stored_messages WHERE session_id=? AND saved_at>=?').all(SESSION_ID, Math.floor(Date.now() / 1000) - RETENTION_SECONDS);
    const storedIndex = await sharedStore.get(SHARED_INDEX_KEY) || {};
    const ids = Array.isArray(storedIndex)
      ? Object.fromEntries(storedIndex.map(id => [String(id), 0]))
      : storedIndex;
    let imported = 0;
    for (const row of rows) {
      const id = String(row.message_id);
      const existing = await sharedStore.get(sharedMessageKey(id));
      if (!existing || Number(existing.saved_at) < Number(row.saved_at)) {
        await sharedStore.set(sharedMessageKey(id), {
          remote_jid: row.remote_jid,
          message_timestamp: row.message_timestamp,
          message_data: Buffer.from(row.message_data).toString('base64'),
          saved_at: Number(row.saved_at),
          references: refsByMessage.get(id) || []
        });
        imported++;
      }
      if (!ids[id] || Number(ids[id]) < Number(row.saved_at)) ids[id] = Number(row.saved_at);
    }
    await sharedStore.set(SHARED_INDEX_KEY, ids);
    for (const [referenceId, messageIds] of refsByReference) {
      const key = sharedReferenceKey(referenceId);
      const existing = await sharedStore.get(key) || [];
      const merged = Array.from(new Set([...existing.map(String), ...messageIds]));
      await sharedStore.set(key, merged);
    }
    await sharedStore.set(marker, true);
    console.log('[KANGO-VV-STORE] Migrated ' + imported + ' retained SQLite message(s) and ' + refsByReference.size + ' reference index(es) to shared ' + DB_TYPE + ' storage.');
  } finally {
    source.close();
  }
}

function collectReferencedMessageIds(value, refs = new Set(), depth = 0) {
  if (!value || typeof value !== 'object' || depth > 12) return refs;
  const stanzaId = value.contextInfo?.stanzaId;
  if (typeof stanzaId === 'string' && stanzaId) refs.add(stanzaId);
  for (const child of Object.values(value)) {
    if (child && typeof child === 'object') collectReferencedMessageIds(child, refs, depth + 1);
  }
  return refs;
}

async function saveMessage(message) {
  const key = message && message.key;
  if (!key || !key.id || !key.remoteJid || !message.message) return false;
  const encoded = proto.WebMessageInfo.encode(message).finish();
  const timestampValue = message.messageTimestamp;
  const timestamp = timestampValue && typeof timestampValue === 'object' ? Number(timestampValue.low ?? timestampValue.toString()) : Number(timestampValue || 0);
  const savedAt = Math.floor(Date.now() / 1000);
  const messageId = String(key.id);
  const remoteJid = String(key.remoteJid);
  const references = Array.from(collectReferencedMessageIds(message));

  if (USE_SHARED_BACKEND) {
    await sharedStore.init();
    return serializeMutation(async () => {
      const previous = await sharedStore.get(sharedMessageKey(messageId));
      for (const oldReference of previous?.references || []) {
        if (references.includes(oldReference)) continue;
        const oldKey = sharedReferenceKey(oldReference);
        const oldIds = await sharedStore.get(oldKey) || [];
        const nextIds = oldIds.filter(value => String(value) !== messageId);
        if (nextIds.length) await sharedStore.set(oldKey, nextIds);
        else if (oldIds.length) await sharedStore.del(oldKey);
      }
      const record = { remote_jid: remoteJid, message_timestamp: Number.isFinite(timestamp) ? Math.trunc(timestamp) : 0, message_data: Buffer.from(encoded).toString('base64'), saved_at: savedAt, references };
      await sharedStore.set(sharedMessageKey(messageId), record);
      const storedIndex = await sharedStore.get(SHARED_INDEX_KEY) || {};
      const ids = Array.isArray(storedIndex)
        ? Object.fromEntries(storedIndex.map(id => [String(id), savedAt]))
        : storedIndex;
      ids[messageId] = savedAt;
      await sharedStore.set(SHARED_INDEX_KEY, ids);
      for (const referenceId of references) {
        const refKey = sharedReferenceKey(referenceId);
        const refIds = await sharedStore.get(refKey) || [];
        if (!refIds.includes(messageId)) refIds.push(messageId);
        await sharedStore.set(refKey, refIds);
      }
      return true;
    });
  }
  if (DB_TYPE === 'none') {
    if (!fileStore) await init();
    fileStore.messages[messageId] = { remote_jid: remoteJid, message_timestamp: Number.isFinite(timestamp) ? Math.trunc(timestamp) : 0, message_data: Buffer.from(encoded).toString('base64'), saved_at: savedAt };
    removeFileMessageReferences(messageId);
    for (const referencedId of references) {
      fileStore.references[referencedId] ||= {};
      fileStore.references[referencedId][messageId] = savedAt;
    }
    scheduleFileStoreFlush();
    return true;
  }
  if (!db) await init();
  insertStatement.run(SESSION_ID, messageId, remoteJid, Number.isFinite(timestamp) ? Math.trunc(timestamp) : 0, Buffer.from(encoded), savedAt);
  deleteReferencesStatement.run(SESSION_ID, messageId);
  for (const referencedId of references) insertReferenceStatement.run(SESSION_ID, referencedId, messageId, savedAt);
  return true;
}

async function getMessage(messageId, remoteJid) {
  if (!messageId) return null;
  if (USE_SHARED_BACKEND) {
    await sharedStore.init();
    const record = await sharedStore.get(sharedMessageKey(messageId));
    if (!record || Number(record.saved_at) < Math.floor(Date.now() / 1000) - RETENTION_SECONDS) return null;
    if (remoteJid && record.remote_jid !== String(remoteJid)) return null;
    try { return proto.WebMessageInfo.decode(Buffer.from(record.message_data, 'base64')); }
    catch (error) { console.error('[KANGO-VV-STORE] Could not decode shared message:', error.message); return null; }
  }
  if (DB_TYPE === 'none') {
    if (!fileStore) await init();
    const record = fileStore.messages[String(messageId)];
    if (!record || Number(record.saved_at) < Math.floor(Date.now() / 1000) - RETENTION_SECONDS) return null;
    if (remoteJid && record.remote_jid !== String(remoteJid)) return null;
    try { return proto.WebMessageInfo.decode(Buffer.from(record.message_data, 'base64')); }
    catch (error) { console.error('[KANGO-VV-STORE] Could not decode file-backed message:', error.message); return null; }
  }
  if (!db) return null;
  const cutoff = Math.floor(Date.now() / 1000) - RETENTION_SECONDS;
  const row = remoteJid
    ? (selectByChatStatement.get(SESSION_ID, String(messageId), String(remoteJid), cutoff) || selectByIdStatement.get(SESSION_ID, String(messageId), cutoff))
    : selectByIdStatement.get(SESSION_ID, String(messageId), cutoff);
  if (!row || !row.message_data) return null;
  try { return proto.WebMessageInfo.decode(Buffer.from(row.message_data)); }
  catch (error) { console.error('[KANGO-VV-STORE] Could not decode stored message:', error.message); return null; }
}

async function getMessagesByReference(referencedMessageId) {
  if (!referencedMessageId) return [];
  const cutoff = Math.floor(Date.now() / 1000) - RETENTION_SECONDS;
  if (USE_SHARED_BACKEND) {
    await sharedStore.init();
    const ids = await sharedStore.get(sharedReferenceKey(referencedMessageId)) || [];
    const results = [];
    for (const id of ids) {
      const message = await getMessage(id);
      if (message) results.push(message);
    }
    return results;
  }
  if (DB_TYPE === 'none') {
    if (!fileStore) await init();
    const ids = Object.keys(fileStore.references[String(referencedMessageId)] || {});
    const results = [];
    for (const id of ids) { const message = await getMessage(id); if (message) results.push(message); }
    if (!results.length) {
      for (const [id, record] of Object.entries(fileStore.messages)) {
        if (Number(record.saved_at) < cutoff) continue;
        try {
          const decoded = proto.WebMessageInfo.decode(Buffer.from(record.message_data, 'base64'));
          if (collectReferencedMessageIds(decoded).has(String(referencedMessageId))) {
            fileStore.references[String(referencedMessageId)] ||= {};
            fileStore.references[String(referencedMessageId)][id] = Number(record.saved_at);
            results.push(decoded);
            fileStoreDirty = true;
          }
        } catch (error) { console.warn('[KANGO-VV-STORE] Skipping unreadable file-backed message:', error.message); }
      }
      if (fileStoreDirty) scheduleFileStoreFlush();
    }
    return results;
  }
  if (!db) return [];
  const rows = selectByReferenceStatement.all(SESSION_ID, String(referencedMessageId), cutoff);
  const results = [];
  for (const row of rows) {
    const stored = selectByIdStatement.get(SESSION_ID, String(row.message_id), cutoff);
    if (!stored || !stored.message_data) continue;
    try { results.push(proto.WebMessageInfo.decode(Buffer.from(stored.message_data))); }
    catch (error) { console.error('[KANGO-VV-STORE] Could not decode referenced message:', error.message); }
  }
  if (!rows.length) {
    for (const stored of selectRecentMessagesStatement.all(SESSION_ID, cutoff)) {
      try {
        const decoded = proto.WebMessageInfo.decode(Buffer.from(stored.message_data));
        if (collectReferencedMessageIds(decoded).has(String(referencedMessageId))) {
          insertReferenceStatement.run(SESSION_ID, String(referencedMessageId), String(stored.message_id), Number(stored.saved_at));
          results.push(decoded);
        }
      } catch (error) { console.warn('[KANGO-VV-STORE] Skipping unreadable row during reference backfill:', error.message); }
    }
  }
  return results;
}

async function close() {
  if (cleanupTimer) clearInterval(cleanupTimer);
  cleanupTimer = null;
  if (USE_SHARED_BACKEND) { await mutationQueue; return; }
  if (DB_TYPE === 'none') {
    if (fileStoreFlushTimer) clearTimeout(fileStoreFlushTimer);
    fileStoreFlushTimer = null;
    try { flushFileStore(); } catch (error) { console.error('[KANGO-VV-STORE] File fallback close flush failed:', error.message); }
    fileStore = null;
    return;
  }
  if (!db) return;
  try { db.close(); } finally {
    db = null;
    insertStatement = null;
    selectByChatStatement = null;
    selectByIdStatement = null;
    selectByReferenceStatement = null;
    selectRecentMessagesStatement = null;
    deleteReferencesStatement = null;
    insertReferenceStatement = null;
    cleanupStatement = null;
    cleanupReferencesStatement = null;
  }
}

module.exports = { init, saveMessage, getMessage, getMessagesByReference, cleanup, close, DB_PATH, FILE_DB_PATH };
