const fetch = require('node-fetch'); 
const fs = require("fs");
const axios = require('axios');
const { exec } = require('child_process');
const { getRandom } = require('../../../kango/myfunc');
const { toMp3, audioToVideo } = require("../../../kango/converter"); 
const path = require('path');
const { getDevice } = require('@whiskeysockets/baileys');

module.exports = [{
  command: ["currency"],
  operate: async ({ m, text, reply, prefix, command }) => {
    //Check for correct input format: amount, from_currency, to_currency
    const parts = text.trim().split(" ");
    if (parts.length !== 3) {
      return reply(`*Usage: ${prefix}${command} [amount] [from_currency] [to_currency]*\nExample: ${prefix}${command} 100 USD GHS`);
    }

    const amount = parseFloat(parts[0]);
    const fromCurrency = parts[1].toUpperCase();
    const toCurrency = parts[2].toUpperCase();

    if (isNaN(amount) || amount <= 0) {
      return reply("Invalid amount. Please enter a positive number.");
    }

    try {
      const apiUrl = `https://apis.davidcyriltech.my.id/tools/convert?amount=${encodeURIComponent(amount)}&from=${encodeURIComponent(fromCurrency)}&to=${encodeURIComponent(toCurrency)}`;
      const response = await fetch(apiUrl);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: "Unable to parse error response" }));
        return reply(`API request failed with status ${response.status}: ${errorData.message || response.statusText}`);
      }

      const data = await response.json();

      if (data.success) {
        reply(`${amount} ${fromCurrency} is equal to ${data.result} ${toCurrency}`);
      } else {
        reply(data.message || "API request failed.");
      }
    } catch (error) {
      console.error("Error converting currency:", error);
      reply("An error occurred while converting the currency.");
    }
  }
}];
