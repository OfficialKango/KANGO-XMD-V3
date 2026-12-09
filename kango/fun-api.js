const axios = require('axios');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

const ENV_PATH = path.resolve(__dirname, '../.env');

function getConfig() {
  let fileConfig = {};
  try { fileConfig = dotenv.parse(fs.readFileSync(ENV_PATH)); } catch (_) {}
  const baseURL = (process.env.KANGO_API_BASE_URL || fileConfig.KANGO_API_BASE_URL ||
    'https://api.officialkango.online/api').replace(/\/+$/, '');
  const apiKey = process.env.KANGO_API_KEY || fileConfig.KANGO_API_KEY;
  if (!apiKey) throw new Error('KANGO API key is missing from the bot .env file.');
  return { baseURL, apiKey };
}

async function getFun(endpoint, params = {}) {
  const { baseURL, apiKey } = getConfig();
  const { data } = await axios.get(baseURL + '/fun/' + endpoint, {
    params, headers: { 'x-api-key': apiKey }, timeout: 18000,
    maxContentLength: 2 * 1024 * 1024
  });
  if (!data || data.status !== true) throw new Error(data?.error || 'KANGO Fun API request failed.');
  return data;
}

async function postFun(endpoint, body = {}) {
  const { baseURL, apiKey } = getConfig();
  const { data } = await axios.post(baseURL + '/fun/' + endpoint, body, { headers: { 'x-api-key': apiKey }, timeout: 60000, maxContentLength: 4 * 1024 * 1024 });
  if (!data || data.status !== true) throw new Error(data?.error || 'KANGO Fun API request failed.');
  return data;
}

async function sendReaction({ Kango, m, reply, command }) {
  try {
    const data = await getFun('reaction', { type: command });
    await Kango.sendImageAsSticker(m.chat, data.url, m, {
      packname: global.packname,
      author: global.author
    });
  } catch (error) {
    console.error('KANGO Fun reaction error:', error.message);
    return reply('❌ The reaction GIF service is temporarily unavailable. Please try again.');
  }
}

module.exports = { getFun, postFun, sendReaction };
