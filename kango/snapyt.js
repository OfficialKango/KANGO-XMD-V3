// SnapYT fallback provider. All tickets/nonces are fetched fresh for each download.
const crypto = require('crypto');
const { spawn } = require('child_process');

const SITE = 'https://www.snapyt.app';
const USER_AGENT = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Mobile Safari/537.36';
const MAX_VIDEO_SOURCE_BYTES = 180 * 1024 * 1024;
const MAX_AUDIO_SOURCE_BYTES = 100 * 1024 * 1024;
const MAX_AUDIO_BYTES = 60 * 1024 * 1024;

function decodeHtml(value) {
  return String(value || '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0*39;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#([0-9]+);/g, (_, n) => String.fromCodePoint(parseInt(n, 10)));
}

function parseAttributes(tag) {
  const attrs = {};
  for (const match of tag.matchAll(/([\w-]+)\s*=\s*(["'])([\s\S]*?)\2/g)) {
    attrs[match[1].toLowerCase()] = decodeHtml(match[3]);
  }
  return attrs;
}

function parseJsonAssignment(source, name) {
  const match = source.match(new RegExp('var\\s+' + name + '\\s*=\\s*(\\{[\\s\\S]*?\\})\\s*;'));
  if (!match) throw new Error(`SnapYT did not provide ${name}`);
  return JSON.parse(match[1]);
}

async function fetchWithTimeout(url, options = {}, timeout = 45000) {
  const response = await fetch(url, {
    ...options,
    signal: AbortSignal.timeout(timeout),
    headers: {
      'User-Agent': USER_AGENT,
      Accept: '*/*',
      ...(options.headers || {})
    }
  });
  if (!response.ok) {
    let detail = '';
    try { detail = (await response.clone().text()).slice(0, 180); } catch (_) {}
    throw new Error(`SnapYT HTTP ${response.status}${detail ? `: ${detail}` : ''}`);
  }
  return response;
}

function convertMp4ToMp3(buffer) {
  return new Promise((resolve, reject) => {
    const ffmpeg = spawn('ffmpeg', [
      '-hide_banner', '-loglevel', 'error', '-i', 'pipe:0',
      '-vn', '-codec:a', 'libmp3lame', '-b:a', '192k', '-f', 'mp3', 'pipe:1'
    ], { stdio: ['pipe', 'pipe', 'pipe'] });
    const chunks = [];
    let size = 0;
    let errorText = '';
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        ffmpeg.kill('SIGKILL');
        reject(new Error('SnapYT audio conversion timed out'));
      }
    }, 120000);
    ffmpeg.stdout.on('data', chunk => {
      size += chunk.length;
      if (size > MAX_AUDIO_BYTES) {
        ffmpeg.kill('SIGKILL');
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          reject(new Error('Converted audio exceeds the bot download limit'));
        }
        return;
      }
      chunks.push(chunk);
    });
    ffmpeg.stderr.on('data', chunk => { errorText = (errorText + chunk.toString()).slice(-1200); });
    ffmpeg.on('error', error => {
      if (!settled) { settled = true; clearTimeout(timer); reject(error); }
    });
    ffmpeg.on('close', code => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (code !== 0 || !size) return reject(new Error(`SnapYT MP3 conversion failed${errorText ? `: ${errorText}` : ''}`));
      resolve(Buffer.concat(chunks));
    });
    ffmpeg.stdin.on('error', () => {});
    ffmpeg.stdin.end(buffer);
  });
}

async function fetchSnapYTMedia(videoUrl, mediaType = 'audio') {
  const parsed = new URL(videoUrl);
  const host = parsed.hostname.toLowerCase();
  if (!['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be', 'www.youtu.be'].includes(host)) {
    throw new Error('A valid YouTube URL is required');
  }
  if (!['audio', 'video'].includes(mediaType)) throw new Error('Invalid SnapYT media type');

  const home = await (await fetchWithTimeout(`${SITE}/`, { headers: { Referer: `${SITE}/` } })).text();
  const nonceMatch = home.match(/var\s+VD_NONCE\s*=\s*["']([^"']+)["']/);
  if (!nonceMatch) throw new Error('SnapYT homepage did not provide a request nonce');

  const form = new URLSearchParams({ action: 'process_video_url', video_url: videoUrl, security: nonceMatch[1] });
  const infoResponse = await fetchWithTimeout(`${SITE}/wp-admin/admin-ajax.php`, {
    method: 'POST',
    headers: {
      Origin: SITE,
      Referer: `${SITE}/`,
      'Content-Type': 'application/x-www-form-urlencoded',
      'X-Requested-With': 'XMLHttpRequest'
    },
    body: form.toString()
  }, 90000);
  const info = await infoResponse.json();
  const previewUrl = info && info.success && info.data && info.data.redirect;
  if (!previewUrl || !previewUrl.startsWith(`${SITE}/`)) {
    throw new Error((info && info.data && info.data.message) || 'SnapYT could not prepare this YouTube video');
  }

  const preview = await (await fetchWithTimeout(previewUrl, { headers: { Referer: `${SITE}/` } }, 90000)).text();
  const hosts = parseJsonAssignment(preview, 'VD_HOSTS');
  const options = [...preview.matchAll(/<option\b[^>]*>/gi)].map(match => parseAttributes(match[0]));
  const formats = options.filter(item => item['data-force'] && item['data-kind'] === 'video+audio' && item['data-ext'] === 'mp4');
  if (!formats.length) throw new Error('SnapYT did not offer a combined MP4 format');

  // Automatically prefer 360p for WhatsApp-sized video; otherwise use the site's recommended format.
  const selected = formats.find(item => /\b360p\b/i.test(String(item['data-label'] || ''))) ||
    formats.find(item => item['data-recommended'] === '1') || formats[0];
  const declaredSize = Number(selected['data-bytes'] || 0);
  const maxSourceBytes = mediaType === 'audio' ? MAX_AUDIO_SOURCE_BYTES : MAX_VIDEO_SOURCE_BYTES;
  if (declaredSize && declaredSize > maxSourceBytes) throw new Error('SnapYT combined MP4 exceeds the fallback size limit');

  const routeName = declaredSize > 50 * 1024 * 1024 ? 'big_file' : 'single';
  const route = hosts[routeName];
  if (!route || !route.u || !route.vt) throw new Error(`SnapYT did not provide a signed ${routeName} download route`);

  const downloadUrl = new URL(selected['data-force']);
  const routeUrl = new URL(route.u);
  downloadUrl.protocol = routeUrl.protocol;
  downloadUrl.host = routeUrl.host;
  downloadUrl.pathname = routeUrl.pathname;
  downloadUrl.searchParams.set('vt', route.vt);
  downloadUrl.searchParams.set('did', crypto.randomBytes(8).toString('hex'));
  downloadUrl.searchParams.set('stream', '1');
  downloadUrl.searchParams.set('busy_ok', '1');
  downloadUrl.searchParams.set('px', 'auto');

  const fileResponse = await fetchWithTimeout(downloadUrl.toString(), {
    headers: {
      Origin: SITE,
      Referer: previewUrl,
      'Sec-Fetch-Site': 'same-site',
      'Sec-Fetch-Mode': 'cors',
      'Sec-Fetch-Dest': 'empty'
    }
  }, 240000);
  const contentType = String(fileResponse.headers.get('content-type') || '').toLowerCase();
  const length = Number(fileResponse.headers.get('content-length') || 0);
  if (length > maxSourceBytes) throw new Error('SnapYT media exceeds the fallback size limit');
  if (contentType.includes('text/html') || contentType.includes('application/json')) {
    throw new Error('SnapYT returned an error page instead of media');
  }
  const source = Buffer.from(await fileResponse.arrayBuffer());
  if (!source.length || source.length > maxSourceBytes || source.toString('ascii', 4, 8) !== 'ftyp') {
    throw new Error('SnapYT returned an invalid or oversized MP4 file');
  }

  const titleMatch = preview.match(/var\s+VIDEO_TITLE\s*=\s*("(?:\\.|[^"\\])*")\s*;/);
  let title = 'YouTube media';
  if (titleMatch) {
    try { title = JSON.parse(titleMatch[1]); } catch (_) {}
  }
  const thumbnailMatch = preview.match(/property=["']og:image["']\s+content=["']([^"']+)/i);
  const thumbnail = thumbnailMatch ? decodeHtml(thumbnailMatch[1]) : undefined;

  if (mediaType === 'audio') {
    const buffer = await convertMp4ToMp3(source);
    return { buffer, title, thumbnail, quality: '192 kbps MP3 (converted)', mimetype: 'audio/mpeg', extension: 'mp3', provider: 'SnapYT' };
  }
  return { buffer: source, title, thumbnail, quality: selected['data-label'] || '360p MP4', mimetype: 'video/mp4', extension: 'mp4', provider: 'SnapYT' };
}

module.exports = { fetchSnapYTMedia };
