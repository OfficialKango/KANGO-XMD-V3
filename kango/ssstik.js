const axios = require('axios');
const cheerio = require('cheerio');
const { spawn } = require('child_process');

const BASE_URL = 'https://ssstik.io';
const USER_AGENT = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36';
const MAX_MEDIA_BYTES = 100 * 1024 * 1024;

function isTikTokUrl(value) {
  try {
    const host = new URL(value).hostname.toLowerCase();
    return host === 'tiktok.com' || host.endsWith('.tiktok.com');
  } catch {
    return false;
  }
}

function convertToMp3(input) {
  return new Promise((resolve, reject) => {
    const ffmpeg = spawn('ffmpeg', [
      '-hide_banner', '-loglevel', 'error', '-i', 'pipe:0',
      '-vn', '-b:a', '192k', '-f', 'mp3', 'pipe:1'
    ]);
    const chunks = [];
    let total = 0;
    let stderr = '';
    const timer = setTimeout(() => ffmpeg.kill('SIGKILL'), 90000);
    ffmpeg.stdout.on('data', chunk => {
      total += chunk.length;
      if (total > 60 * 1024 * 1024) ffmpeg.kill('SIGKILL');
      else chunks.push(chunk);
    });
    ffmpeg.stderr.on('data', chunk => { stderr += chunk.toString(); });
    ffmpeg.on('error', error => { clearTimeout(timer); reject(error); });
    ffmpeg.on('close', code => {
      clearTimeout(timer);
      if (code !== 0 || !chunks.length) return reject(new Error(`Audio conversion failed: ${stderr.slice(-300)}`));
      resolve(Buffer.concat(chunks));
    });
    ffmpeg.stdin.on('error', () => {});
    ffmpeg.stdin.end(input);
  });
}

async function fetchSSSTikMedia(videoUrl, mediaType = 'video') {
  if (!isTikTokUrl(videoUrl)) throw new Error('Please provide a valid TikTok URL.');
  if (!['video', 'audio'].includes(mediaType)) throw new Error('Unsupported TikTok media type.');

  const client = axios.create({
    baseURL: BASE_URL,
    timeout: 30000,
    maxContentLength: MAX_MEDIA_BYTES,
    maxBodyLength: MAX_MEDIA_BYTES,
    headers: {
      'user-agent': USER_AGENT,
      accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
    }
  });

  // Fetch the live page first so the request uses the site's current frontend state.
  const home = await client.get('/');
  if (home.status !== 200) throw new Error(`SSSTik homepage returned HTTP ${home.status}.`);

  const response = await client.post('/abc?url=dl', new URLSearchParams({
    id: videoUrl,
    locale: 'en',
    tt: ''
  }).toString(), {
    headers: {
      'content-type': 'application/x-www-form-urlencoded',
      origin: BASE_URL,
      referer: `${BASE_URL}/`
    }
  });

  const $ = cheerio.load(response.data || '');
  const links = [];
  $('a[href]').each((_, element) => {
    const href = $(element).attr('href');
    const label = $(element).text().trim();
    if (!href) return;
    try {
      const parsed = new URL(href);
      if (parsed.hostname === 'tikcdn.io' || parsed.hostname.endsWith('.tikcdn.io')) {
        links.push({ label, url: parsed.toString() });
      }
    } catch {}
  });

  const selected = mediaType === 'video'
    ? links.find(item => /without watermark/i.test(item.label))
    : links.find(item => /download mp3/i.test(item.label));
  if (!selected) {
    const pageMessage = $('body').text().replace(/\s+/g, ' ').trim().slice(0, 180);
    throw new Error(`SSSTik did not return a ${mediaType} download link.${pageMessage ? ` ${pageMessage}` : ''}`);
  }

  const download = await axios.get(selected.url, {
    responseType: 'arraybuffer',
    timeout: 60000,
    maxContentLength: MAX_MEDIA_BYTES,
    headers: { 'user-agent': USER_AGENT, referer: `${BASE_URL}/` }
  });
  let buffer = Buffer.from(download.data);
  if (!buffer.length || buffer.length > MAX_MEDIA_BYTES) throw new Error('SSSTik returned an empty or oversized media file.');

  const title = $('h2').first().text().trim() || 'TikTok media';
  if (mediaType === 'video') {
    if (buffer.length < 12 || buffer.toString('ascii', 4, 8) !== 'ftyp') {
      throw new Error('SSSTik video response is not a valid MP4 file.');
    }
    return { buffer, title, mimetype: 'video/mp4', extension: 'mp4', provider: 'SSSTik' };
  }

  // The site's button says MP3, but the captured and live response is M4A.
  // Convert it to a genuine MP3 at 192 kbps before sending to WhatsApp.
  const isMp3 = buffer.subarray(0, 3).toString() === 'ID3' ||
    (buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0);
  if (!isMp3) buffer = await convertToMp3(buffer);
  if (buffer.subarray(0, 3).toString() !== 'ID3' && !(buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0)) {
    throw new Error('SSSTik audio conversion did not produce a valid MP3.');
  }
  if (buffer.length > 60 * 1024 * 1024) throw new Error('Converted TikTok audio exceeds the 60 MB limit.');
  return { buffer, title, mimetype: 'audio/mpeg', extension: 'mp3', quality: '192 kbps', provider: 'SSSTik' };
}

module.exports = { fetchSSSTikMedia };
