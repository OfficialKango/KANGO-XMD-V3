const axios = require('axios');

// Keep private-chat conversation history inside the AI module.
const chatHistory = Object.create(null);

async function handleChatbotMessage(sock, message) {
  try {
    const senderId = message.sender;
    const promptText = message.message?.extendedTextMessage?.text || message.message?.conversation || '';

    if (!promptText.trim()) return;

    if (!chatHistory[senderId]) chatHistory[senderId] = [];

    if (promptText.trim().toLowerCase() === 'reset') {
      chatHistory[senderId] = [];
      return await sock.sendMessage(message.chat, { text: 'Chat history reset!' }, { quoted: message });
    }

    chatHistory[senderId].push({ role: 'user', content: promptText.trim() });
    if (chatHistory[senderId].length > 6) {
      chatHistory[senderId] = chatHistory[senderId].slice(-6);
    }

    await sock.sendPresenceUpdate('composing', message.chat);
    await sock.sendMessage(message.chat, { react: { text: '⏱️', key: message.key } });

    const conversation = chatHistory[senderId]
      .map(item => `${item.role}: ${item.content}`)
      .join('\n');

    const apiUrls = [
      `https://api.siputzx.my.id/api/ai/gpt3?prompt=You%20are%20a%20helpful%20assistant&content=${encodeURIComponent(conversation)}`,
      `https://api.siputzx.my.id/api/ai/meta-llama-33-70B-instruct-turbo?content=${encodeURIComponent(conversation)}`,
      `https://bk9.fun/ai/jeeves-chat?q=${encodeURIComponent(promptText.trim())}`
    ];

    let responseText = null;
    for (let i = 0; i < apiUrls.length; i++) {
      try {
        const response = await axios.get(apiUrls[i]);
        const data = response.data;
        if (data?.data || data?.BK9 || data?.response || data?.result) {
          responseText = data.data || data.BK9 || data.response || data.result;
          break;
        }
      } catch (error) {
        console.error(`[AI] Provider ${i + 1} failed:`, error.message);
      }
    }

    if (responseText) {
      chatHistory[senderId].push({ role: 'assistant', content: responseText });
      await sock.sendMessage(message.chat, { text: responseText }, { quoted: message });
      await sock.sendMessage(message.chat, { react: { text: '💬', key: message.key } });
    } else {
      await sock.sendMessage(message.chat, { text: '❌ Failed to get a valid response from the chatbot.' }, { quoted: message });
      await sock.sendMessage(message.chat, { react: { text: '✖️', key: message.key } });
    }
  } catch (error) {
    console.error('[AI] Chatbot handler error:', error);
    await sock.sendMessage(message.chat, { text: '⚠️ An error occurred while processing the chatbot command.' }, { quoted: message });
    await sock.sendMessage(message.chat, { react: { text: '✖️', key: message.key } });
  }
}

module.exports = { handleChatbotMessage };
