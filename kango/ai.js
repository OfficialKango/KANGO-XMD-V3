const axios = require('axios');

const WORKER_AI_URL = 'https://all-in-1-ais.officialhectormanuel.workers.dev/';
const NEXORACLE_API_KEY = '08da4ef3bedbb2a90a';
const MATRIX_API_KEY = 'MatrixZatKing';

async function workerChat(prompt, model) {
  const response = await axios.get(WORKER_AI_URL, {
    params: { query: prompt, model }
  });
  return response.data;
}

async function chatgpt(prompt) {
  const response = await axios.get('https://api.nexoracle.com/ai/chatgpt', {
    params: { apikey: NEXORACLE_API_KEY, prompt }
  });
  return response.data;
}

async function matrixGemini(prompt) {
  const response = await axios.get('https://api.nexoracle.com/ai/gemini', {
    params: { apikey: MATRIX_API_KEY, prompt }
  });
  return response.data;
}

async function doppleAI(prompt) {
  const response = await axios.get('https://xploader-api.vercel.app/doppleai', {
    params: { prompt }
  });
  return response.data;
}

async function llama(prompt) {
  const response = await axios.get('https://bk9.fun/ai/llama', {
    params: { q: prompt }
  });
  return response.data;
}

async function metaAI(prompt) {
  const response = await axios.get('https://api.siputzx.my.id/api/ai/meta-llama-33-70B-instruct-turbo', {
    params: { content: prompt }
  });
  return response.data;
}

async function mistral(prompt) {
  const response = await axios.get('https://api.siputzx.my.id/api/ai/mistral-7b-instruct-v0.2', {
    params: { content: prompt }
  });
  return response.data;
}

async function perplexity(prompt) {
  const response = await axios.get('https://aimodels.officialhectormanuel.workers.dev/ask', {
    params: { prompt, model: 'Perplexity AI' }
  });
  return response.data;
}

function generateImageUrl(prompt) {
  return `https://api.gurusensei.workers.dev/dream?prompt=${encodeURIComponent(prompt)}`;
}

function imagenUrl(prompt) {
  return `https://bk9.fun/ai/magicstudio?prompt=${encodeURIComponent(prompt)}`;
}

function imagineUrl(prompt) {
  return `https://api.siputzx.my.id/api/ai/flux?prompt=${encodeURIComponent(prompt)}`;
}

function photoAIUrl(prompt) {
  return `https://api.siputzx.my.id/api/ai/dreamshaper?prompt=${encodeURIComponent(prompt)}`;
}

module.exports = {
  workerChat,
  chatgpt,
  matrixGemini,
  doppleAI,
  llama,
  metaAI,
  mistral,
  perplexity,
  generateImageUrl,
  imagenUrl,
  imagineUrl,
  photoAIUrl
};
