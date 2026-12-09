const axios = require('axios');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

const ENV_PATH = path.resolve(__dirname, '../.env');

function getConfig() {
  let fileConfig = {};
  try {
    fileConfig = dotenv.parse(fs.readFileSync(ENV_PATH));
  } catch (_) {}

  const baseURL = (process.env.KANGO_API_BASE_URL || fileConfig.KANGO_API_BASE_URL || 'https://api.officialkango.online/api').replace(/\/+$/, '');
  const apiKey = process.env.KANGO_API_KEY || fileConfig.KANGO_API_KEY;
  if (!apiKey) throw new Error('KANGO API key is not configured in the bot .env file.');
  return { baseURL, apiKey };
}

async function fetchYouTubePlay(query) {
  const search = String(query || '').trim();
  if (!search) throw new Error('Please provide a song name.');

  const { baseURL, apiKey } = getConfig();
  const response = await axios.get(`${baseURL}/ytplay`, {
    params: { query: search },
    headers: { 'x-api-key': apiKey },
    timeout: 60000
  });

  const data = response.data;
  if (!data || data.status !== true) {
    throw new Error(data?.error || 'Your YouTube Play API could not find a result.');
  }

  const download = (data.downloads || []).find(item => item?.downloadUrl && (item.type === 'audio' || item.format === 'mp3'))
    || (data.downloads || []).find(item => item?.downloadUrl);
  if (!download) throw new Error('Your YouTube Play API did not return an MP3 download link.');

  const audioResponse = await axios.get(download.downloadUrl, {
    responseType: 'arraybuffer',
    timeout: 180000,
    maxContentLength: 80 * 1024 * 1024,
    maxBodyLength: 80 * 1024 * 1024
  });

  const buffer = Buffer.from(audioResponse.data || []);
  const mimetype = String(audioResponse.headers['content-type'] || 'audio/mpeg').split(';')[0];
  if (audioResponse.status !== 200 || buffer.length < 1000 || !mimetype.startsWith('audio/')) {
    throw new Error('Your YouTube Play API returned an invalid or empty audio file.');
  }

  return {
    buffer,
    title: data.content?.title || search,
    thumbnail: data.content?.thumbnail || null,
    duration: data.content?.duration || null,
    quality: download.quality || 'MP3',
    mimetype
  };
}

module.exports = { fetchYouTubePlay };
