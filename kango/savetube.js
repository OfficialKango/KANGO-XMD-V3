// SaveTube integration: decrypt each fresh info response and download media in-process.
const SAVETUBE_AES_KEY = Buffer.from('C5D58EF67A7584E4A29F6C35BBC4EB12', 'hex');

async function fetchSaveTubeMedia(videoUrl, mediaType = 'audio') {
  const parsed = new URL(videoUrl);
  const host = parsed.hostname.toLowerCase();
  if (!['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be', 'www.youtu.be'].includes(host)) {
    throw new Error('A valid YouTube URL is required');
  }
  if (!['audio', 'video'].includes(mediaType)) throw new Error('Invalid SaveTube media type');

  const headers = { Origin: 'https://save-tube.com', Referer: 'https://save-tube.com/' };
  const get = async (url, options = {}) => {
    const res = await fetch(url, {
      ...options,
      headers: { ...headers, ...(options.headers || {}) },
      signal: AbortSignal.timeout(180000)
    });
    if (!res.ok) throw new Error(`SaveTube request failed: HTTP ${res.status}`);
    return res;
  };

  const cdnResult = await (await get('https://media.savetube.vip/api/random-cdn')).json();
  const cdn = String(cdnResult.cdn || '').replace('https://', '').replace('http://', '').replace(/\/$/, '');
  if (!cdn.endsWith('.savetube.vip') || !cdn.split('').every(c => /[a-z0-9.-]/i.test(c))) {
    throw new Error('SaveTube returned an invalid CDN');
  }

  const info = await (await get(`https://${cdn}/v2/info`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: videoUrl })
  })).json();
  if (!info.status || !info.data) throw new Error(info.message || 'SaveTube could not read this video');

  const encrypted = Buffer.from(info.data, 'base64');
  if (encrypted.length <= 16 || (encrypted.length - 16) % 16) throw new Error('Malformed SaveTube encrypted response');
  const decipher = require('crypto').createDecipheriv('aes-128-cbc', SAVETUBE_AES_KEY, encrypted.subarray(0, 16));
  const plain = Buffer.concat([decipher.update(encrypted.subarray(16)), decipher.final()]);
  const metadata = JSON.parse(plain.toString('utf8'));
  if (!metadata.key) throw new Error('SaveTube response has no download key');

  const formats = mediaType === 'audio' ? (metadata.audio_formats || []) : (metadata.video_formats || []);
  const preference = mediaType === 'audio' ? ['128'] : ['360', '240', '144', '480', '720'];
  let chosen = null;
  for (const quality of preference) {
    chosen = formats.find(item => String(item.quality || item.height) === quality && item.url);
    if (chosen) break;
  }
  if (!chosen) chosen = formats.find(item => item.url) || null;

  let downloadUrl = chosen && chosen.url;
  let quality = String(chosen && (chosen.quality || chosen.height) || (mediaType === 'audio' ? '128' : '360'));
  if (!downloadUrl) {
    if (mediaType === 'audio') quality = '128';
    else quality = preference.find(q => formats.some(item => String(item.quality || item.height) === q)) || quality;
    const result = await (await get(`https://${cdn}/download`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ downloadType: mediaType, quality, key: metadata.key })
    })).json();
    downloadUrl = result && result.data && result.data.downloadUrl;
    if (!result.status || !downloadUrl) throw new Error(result.message || 'SaveTube did not return a download URL');
  }

  const fileResponse = await fetch(downloadUrl, { signal: AbortSignal.timeout(240000) });
  if (!fileResponse.ok) throw new Error(`SaveTube media download failed: HTTP ${fileResponse.status}`);
  const maxSize = mediaType === 'audio' ? 60 * 1024 * 1024 : 180 * 1024 * 1024;
  const length = Number(fileResponse.headers.get('content-length') || 0);
  if (length > maxSize) throw new Error('Media file exceeds the bot download limit');
  const buffer = Buffer.from(await fileResponse.arrayBuffer());
  if (!buffer.length || buffer.length > maxSize) throw new Error('Downloaded media is empty or too large');

  return {
    buffer,
    title: metadata.title || 'YouTube media',
    thumbnail: metadata.thumbnail,
    duration: metadata.durationLabel || metadata.duration,
    videoId: metadata.id,
    quality,
    mimetype: mediaType === 'audio' ? 'audio/mpeg' : 'video/mp4',
    extension: mediaType === 'audio' ? 'mp3' : 'mp4'
  };
}

module.exports = { fetchSaveTubeMedia };
