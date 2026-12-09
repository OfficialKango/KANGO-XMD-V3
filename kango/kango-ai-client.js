'use strict';

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const axios = require('axios');

const BASE_URL = String(process.env.KANGO_API_BASE_URL || '').trim().replace(/\/+$/, '');
const API_KEY = String(process.env.KANGO_API_KEY || '').trim();

if (!BASE_URL) console.warn('[KANGO AI] KANGO_API_BASE_URL is not configured.');

async function askKangoAI(endpoint, prompt) {
  const question = String(prompt || '').trim();
  if (!question) throw new Error('Please enter a question.');
  if (!BASE_URL) throw new Error('Kango API base URL is not configured.');
  if (!API_KEY) throw new Error('Kango API key is not configured.');

  const route = String(endpoint || '').replace(/^\/+/, '');
  if (!/^[a-z0-9-]+$/i.test(route)) throw new Error('Invalid Kango AI endpoint.');

  try {
    const { data } = await axios.get(`${BASE_URL}/${route}`, {
      params: { query: question },
      headers: { 'x-api-key': API_KEY },
      timeout: 90000,
      maxContentLength: 5 * 1024 * 1024
    });

    if (!data || data.status !== true || typeof data.response !== 'string' || !data.response.trim()) {
      throw new Error(data?.details || data?.error || 'Kango AI returned an empty response.');
    }
    return data.response.trim();
  } catch (error) {
    const message = error.response?.data?.details || error.response?.data?.error || error.message || 'Unknown API error';
    throw new Error(String(message).slice(0, 350));
  }
}

module.exports = { askKangoAI };
