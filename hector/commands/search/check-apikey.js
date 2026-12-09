const { acr } = require('../../../kango/shazam');
const fetch = require('node-fetch');
const axios = require('axios');
const fs = require('fs');
const moment = require('moment-timezone');
const yts = require('yt-search');

module.exports = [{
  command: ["check-apikey", "apikeystatus"],
  operate: async ({ m, text, reply }) => {
    if (!text) {
      return reply("Please provide your API key or a full API URL.\nExample:\n*.check-apikey MatrixZatKing*\n*.check-apikey https://api.nexoracle.com/check/apikey?apikey=MatrixZatKing*");
    }

    let url = "";
    if (text.includes("http")) {
      url = text.trim();
    } else {
      // If only API key is provided, use the API status checker
      url = `https://api.nexoracle.com/check/apikey?apikey=${encodeURIComponent(text.trim())}`;
    }

    try {
      const res = await axios.get(url);
      const data = res.data;

      if (!data || !data.result) {
        return reply("❌ Invalid or expired API key.");
      }

      let message = "🔍 *API Key Status:*\n\n";
      message += "👤 *Owner:* " + data.owner + "\n";
      message += "📛 *Username:* " + data.result.Username + "\n";
      message += "💳 *Plan:* " + data.result.Plan + "\n";
      message += "🔢 *API Limit:* " + data.result.Api_Limit + "\n";
      message += "📅 *Expiry Date:* " + data.result.Expirey_Date + "\n";
      message += "✅ *Message:* " + data.result.Message + "\n";

      reply(message);
    } catch (err) {
      console.error("API key check error:", err?.response?.data || err.message);
      reply("*An error occurred while checking the API key.*");
    }
  }
}];