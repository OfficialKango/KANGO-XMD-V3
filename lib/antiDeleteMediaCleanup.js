'use strict';

const fs = require('fs');
const path = require('path');

const DEFAULT_RETENTION_HOURS = 24;
const DEFAULT_INTERVAL_HOURS = 6;
const MANAGED_MEDIA_FILE = /\.(?:gif|png|mp4|jpg|jpeg|webp|webm|part)$/i;

function positiveHours(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 && parsed <= 24 * 365 ? parsed : fallback;
}

function getMessageTimestampSeconds(message) {
  let value = message?.messageTimestamp ?? message?.timestamp;
  if (value && typeof value === 'object' && value.low !== undefined) value = value.low;
  value = Number(value);
  if (!Number.isFinite(value) || value <= 0) return null;
  return value > 1e12 ? Math.floor(value / 1000) : Math.floor(value);
}

function collectLiveMediaReferences(storedMessages, nowMs, retentionMs, mediaDir) {
  const references = new Set();
  const root = path.resolve(mediaDir) + path.sep;

  for (const messages of Object.values(storedMessages || {})) {
    if (!messages || typeof messages !== 'object') continue;
    for (const message of Object.values(messages)) {
      const rawPath = message?.mediaPath;
      if (typeof rawPath !== 'string' || !rawPath) continue;

      const resolved = path.resolve(rawPath);
      if (!resolved.startsWith(root)) continue;

      const timestamp = getMessageTimestampSeconds(message);
      // Unknown timestamps are kept conservatively; never delete media that
      // may still be the only recoverable copy of a message.
      if (timestamp === null || nowMs - timestamp * 1000 <= retentionMs) {
        references.add(resolved);
      }
    }
  }
  return references;
}

async function cleanupAntiDeleteMedia({
  mediaDir,
  storedMessages,
  retentionMs = DEFAULT_RETENTION_HOURS * 60 * 60 * 1000,
  now = Date.now()
}) {
  const liveReferences = collectLiveMediaReferences(storedMessages, now, retentionMs, mediaDir);
  const removed = [];
  const keptReferenced = [];
  const cutoff = now - retentionMs;

  let entries;
  try {
    entries = await fs.promises.readdir(mediaDir, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return { removed, keptReferenced, scanned: 0 };
    throw error;
  }

  for (const entry of entries) {
    if (!entry.isFile() || !MANAGED_MEDIA_FILE.test(entry.name)) continue;
    const filePath = path.resolve(mediaDir, entry.name);
    try {
      const stats = await fs.promises.stat(filePath);
      if (liveReferences.has(filePath)) {
        keptReferenced.push(filePath);
        continue;
      }
      if (stats.mtimeMs <= cutoff) {
        await fs.promises.unlink(filePath);
        removed.push(filePath);
      }
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }

  return { removed, keptReferenced, scanned: entries.length };
}


async function cleanupStaleCommandMedia({ mediaDir, retentionMs = 6 * 60 * 60 * 1000, now = Date.now() }) {
  const removed = [];
  let entries;
  try {
    entries = await fs.promises.readdir(mediaDir, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return { removed, scanned: 0 };
    throw error;
  }
  const cutoff = now - retentionMs;
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.startsWith('kango-media-')) continue;
    const filePath = path.join(mediaDir, entry.name);
    try {
      const stats = await fs.promises.stat(filePath);
      if (stats.mtimeMs <= cutoff) {
        await fs.promises.unlink(filePath);
        removed.push(filePath);
      }
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  return { removed, scanned: entries.length };
}


async function cleanupStaleTempDirs({ tempDir, prefix, retentionMs = 6 * 60 * 60 * 1000, now = Date.now() }) {
  if (!prefix || prefix.includes('/') || prefix.includes('\\')) throw new Error('A safe temporary-directory prefix is required.');
  const removed = [];
  let entries;
  try {
    entries = await fs.promises.readdir(tempDir, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return { removed, scanned: 0 };
    throw error;
  }
  const cutoff = now - retentionMs;
  for (const entry of entries) {
    if (!entry.isDirectory() || !entry.name.startsWith(prefix)) continue;
    const dirPath = path.join(tempDir, entry.name);
    try {
      const stats = await fs.promises.stat(dirPath);
      if (stats.mtimeMs <= cutoff) {
        await fs.promises.rm(dirPath, { recursive: true, force: true });
        removed.push(dirPath);
      }
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  return { removed, scanned: entries.length };
}

module.exports = {
  DEFAULT_RETENTION_HOURS,
  DEFAULT_INTERVAL_HOURS,
  positiveHours,
  getMessageTimestampSeconds,
  collectLiveMediaReferences,
  cleanupAntiDeleteMedia,
  cleanupStaleCommandMedia,
  cleanupStaleTempDirs
};
