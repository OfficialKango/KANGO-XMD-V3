const axios = require('axios');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const { spawn } = require('child_process');

const ENV_PATH = path.resolve(__dirname, '../.env');
const MAX_MEDIA_BYTES = 180 * 1024 * 1024;

function getConfig() {
  let fileConfig = {};
  try { fileConfig = dotenv.parse(fs.readFileSync(ENV_PATH)); } catch (_) {}
  const baseURL = (process.env.KANGO_API_BASE_URL || fileConfig.KANGO_API_BASE_URL ||
    'https://api.officialkango.online/api').replace(/\/+$/, '');
  const apiKey = process.env.KANGO_API_KEY || fileConfig.KANGO_API_KEY;
  if (!apiKey) throw new Error('KANGO API key is missing from the bot .env file.');
  return { baseURL, apiKey };
}

async function apiGet(endpoint, params) {
  const { baseURL, apiKey } = getConfig();
  const response = await axios.get(`${baseURL}/${endpoint}`, {
    params, headers: { 'x-api-key': apiKey },
    timeout: 120000, maxContentLength: 12 * 1024 * 1024
  });
  const data = response.data;
  if (!data || data.status !== true) {
    throw new Error(data?.error || `KANGO API request failed (${response.status}).`);
  }
  return data;
}

function safeName(value, fallback = 'KANGO-Media') {
  return String(value || fallback).replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').trim().slice(0, 100) || fallback;
}

function chooseDownload(downloads, type) {
  const list = Array.isArray(downloads) ? downloads.filter(item => item?.downloadUrl) : [];
  if (!list.length) throw new Error('KANGO API returned no downloadable media.');
  if (type === 'audio') {
    return list.find(item => item.type === 'audio' || /mp3|m4a|aac/i.test(item.format || '')) || list[0];
  }
  const videos = list.filter(item => item.type === 'video' || /mp4|m3u8|webm/i.test(item.format || ''));
  const candidates = videos.length ? videos : list;
  const quality = item => {
    const match = String(item.quality || item.label || '').match(/(\d{3,4})\s*p?/i);
    return match ? Number(match[1]) : 0;
  };
  // Prefer 360p (or the nearest lower quality) to keep WhatsApp uploads lighter.
  const atOrBelow = candidates.filter(item => quality(item) > 0 && quality(item) <= 360)
    .sort((a, b) => quality(b) - quality(a));
  if (atOrBelow.length) return atOrBelow[0];
  const known = candidates.filter(item => quality(item) > 0).sort((a, b) => quality(a) - quality(b));
  return known[0] || candidates[0];
}

async function fetchBinary(url, expectedType) {
  const response = await axios.get(url, {
    responseType: 'arraybuffer', timeout: 180000,
    maxContentLength: MAX_MEDIA_BYTES, maxBodyLength: MAX_MEDIA_BYTES
  });
  const buffer = Buffer.from(response.data || []);
  let mimetype = String(response.headers['content-type'] || '').split(';')[0].toLowerCase();
  if (response.status !== 200 || buffer.length < 500) throw new Error('KANGO API returned an empty media file.');

  // Some valid KANGO API media links are served as application/octet-stream.
  // Verify the file signature before accepting them, then normalize the MIME type
  // so WhatsApp receives a recognizable media type.
  if (mimetype === 'application/octet-stream' || !mimetype) {
    const isMp4 = buffer.length >= 12 && buffer.toString('ascii', 4, 8) === 'ftyp';
    const isWebm = buffer.length >= 4 && buffer.subarray(0, 4).equals(Buffer.from([0x1A, 0x45, 0xDF, 0xA3]));
    const isMpegTs = buffer.length > 188 && buffer[0] === 0x47 && buffer[188] === 0x47;
    const isMp3 = buffer.subarray(0, 3).toString('ascii') === 'ID3' ||
      (buffer[0] === 0xFF && (buffer[1] & 0xE0) === 0xE0);
    const isJpeg = buffer[0] === 0xFF && buffer[1] === 0xD8 && buffer[2] === 0xFF;
    const isPng = buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const isGif = buffer.subarray(0, 3).toString('ascii') === 'GIF';
    if (isMp4) mimetype = 'video/mp4';
    else if (isWebm) mimetype = 'video/webm';
    else if (isMpegTs) mimetype = 'video/mp2t';
    else if (isMp3) mimetype = 'audio/mpeg';
    else if (isJpeg) mimetype = 'image/jpeg';
    else if (isPng) mimetype = 'image/png';
    else if (isGif) mimetype = 'image/gif';
  }
  if (expectedType && !mimetype.startsWith(expectedType + '/')) {
    throw new Error(`KANGO API returned ${mimetype || 'unknown'}; the downloaded file did not match the expected ${expectedType} media type.`);
  }
  return { buffer, mimetype };
}

async function fetchYouTubeMedia(url, type = 'audio') {
  const data = await apiGet(type === 'video' ? 'ytmp4dl' : 'ytmp3dl', { url });
  const selected = chooseDownload(data.downloads, type);
  const media = await fetchBinary(selected.downloadUrl, type);
  return {
    ...media, title: safeName(data.content?.title, 'YouTube'),
    quality: selected.quality || (type === 'audio' ? 'MP3' : 'Available')
  };
}

async function fetchInstagramMedia(url) {
  const data = await apiGet('instadl', { url });
  const downloads = (data.downloads || []).filter(item => item?.downloadUrl).slice(0, 10);
  if (!downloads.length) throw new Error('KANGO API found no public Instagram media.');
  const items = [];
  for (const item of downloads) {
    const type = item.type === 'image' || item.format === 'image' ? 'image' : 'video';
    const media = await fetchBinary(item.downloadUrl, type);
    items.push({ ...media, type });
  }
  return { title: safeName(data.content?.title, 'Instagram'), items };
}

async function fetchTikTokMedia(url, type = 'video') {
  const data = await apiGet('tikdl', { url });
  const selected = chooseDownload(data.downloads, type);
  const media = await fetchBinary(selected.downloadUrl, type === 'audio' ? 'audio' : 'video');
  return { ...media, title: safeName(data.content?.title || data.content?.description, 'TikTok') };
}

function fetchPinterestStream(url) {
  return new Promise((resolve, reject) => {
    const ffmpeg = spawn('ffmpeg', [
      '-hide_banner', '-loglevel', 'error', '-i', url,
      '-c', 'copy', '-movflags', 'frag_keyframe+empty_moov',
      '-f', 'mp4', 'pipe:1'
    ], { stdio: ['ignore', 'pipe', 'pipe'] });
    const chunks = [];
    let size = 0;
    let stderr = '';
    const timer = setTimeout(() => ffmpeg.kill('SIGKILL'), 150000);
    ffmpeg.stdout.on('data', chunk => {
      size += chunk.length;
      if (size > MAX_MEDIA_BYTES) ffmpeg.kill('SIGKILL');
      else chunks.push(chunk);
    });
    ffmpeg.stderr.on('data', chunk => { stderr = (stderr + chunk.toString()).slice(-3000); });
    ffmpeg.on('error', error => { clearTimeout(timer); reject(error); });
    ffmpeg.on('close', code => {
      clearTimeout(timer);
      const buffer = Buffer.concat(chunks);
      if (code !== 0 || buffer.length < 500) {
        return reject(new Error(stderr.trim() || 'Could not convert the Pinterest stream to MP4.'));
      }
      resolve({ buffer, mimetype: 'video/mp4' });
    });
  });
}

async function fetchPinterestMedia(url) {
  const data = await apiGet('pinterestdl', { url });
  const selected = chooseDownload(data.downloads, 'video');
  const media = /m3u8/i.test(selected.format || '') || /\.m3u8(?:[?#]|$)/i.test(selected.downloadUrl)
    ? await fetchPinterestStream(selected.downloadUrl)
    : await fetchBinary(selected.downloadUrl, 'video');
  return { ...media, title: safeName(data.content?.title, 'Pinterest') };
}

module.exports = { fetchYouTubeMedia, fetchInstagramMedia, fetchTikTokMedia, fetchPinterestMedia };
