const fs = require('fs'); 
const { sleep } = require('../../../kango/myfunc');
const { generateProfilePicture } = require('@whiskeysockets/baileys');
const isAdmin = require('../../../kango/isAdmin');
const { resolvePNJid } = isAdmin;

module.exports = [{
  command: ["joinlist"],
  tags: ["group"],
  help: ["joinlist"],
  operate: async ({ Kango, m, reply }) => {
    try {
      const groupId = m.chat;
      const metadata = await Kango.groupMetadata(groupId);
      const groupName = metadata.subject;
      const pendingList = await Kango.groupRequestParticipantsList(groupId);

      if (!pendingList || pendingList.length === 0) {
        return reply(`*No pending join requests found in group ${groupName}.*`);
      }

      const countryCodes = {
        "92": "Pakistan 🇵🇰",
        "234": "Nigeria 🇳🇬",
        "254": "Kenya 🇰🇪",
        "1": "USA 🇺🇸",
        "44": "UK 🇬🇧",
        "212": "Morocco 🇲🇦",
        "233": "Ghana 🇬🇭",
        "255": "Tanzania 🇹🇿",
        "242": "Congo 🇨🇬",
        "276": "South Africa 🇿🇦",
        "91": "India 🇮🇳",
        "62": "Indonesia 🇮🇩",
        "880": "Bangladesh 🇧🇩",
        "201": "Egypt 🇪🇬",
        "252": "Somalia 🇸🇴",
        "263": "Zimbabwe 🇿🇼",
        "277": "South Africa 🇿🇦",
        "947": "Sri Lanka 🇱🇰",
        "966": "Saudi Arabia 🇸🇦",
        "971": "UAE 🇦🇪",
        "393": "San Marino 🇸🇲",
        "358": "Finland 🇫🇮"
      };

      let grouped = {};

      for (let i = 0; i < pendingList.length; i++) {
        const p = pendingList[i];
        const rawJid = p.jid || p.user || '';
        const resolvedJid = rawJid.endsWith('@lid')
          ? await resolvePNJid(Kango, rawJid)
          : rawJid;
        const number = resolvedJid && resolvedJid.endsWith('@s.whatsapp.net')
          ? resolvedJid.split('@')[0].split(':')[0].replace(/[^0-9]/g, '')
          : '';
        let code = number ? number.substring(0, 3) : 'unknown';

        // handle specific longer prefixes
        if (number.startsWith("923")) code = "92";
        else if (number.startsWith("234")) code = "234";
        else if (number.startsWith("254")) code = "254";
        else if (number.startsWith("212")) code = "212";
        else if (number.startsWith("233")) code = "233";
        else if (number.startsWith("255")) code = "255";
        else if (number.startsWith("276")) code = "276";
        else if (number.startsWith("880")) code = "880";
        else if (number.startsWith("201")) code = "201";
        else if (number.startsWith("252")) code = "252";
        else if (number.startsWith("263")) code = "263";
        else if (number.startsWith("277")) code = "277";
        else if (number.startsWith("947")) code = "947";
        else if (number.startsWith("966")) code = "966";
        else if (number.startsWith("971")) code = "971";
        else if (number.startsWith("393")) code = "393";
        else if (number.startsWith("358")) code = "358";
        else if (number.startsWith("1")) code = "1";
        else if (number.startsWith("44")) code = "44";
        else if (number.startsWith("91")) code = "91";
        else if (number.startsWith("62")) code = "62";
        else if (number.startsWith("242")) code = "242";

        if (!grouped[code]) grouped[code] = [];
        grouped[code].push(number
          ? `*${i + 1}.* ${number}`
          : `*${i + 1}.* Phone number hidden by WhatsApp privacy`);
      }

      let text = `*Total Pending Join Requests for Group: ${groupName}: ${pendingList.length}*\n`;

      if (grouped["92"]) {
        text += `\n*Pakistan 🇵🇰:*\n${grouped["92"].join("\n")}`;
        delete grouped["92"];
      }

      for (let code in grouped) {
        text += `\n*${countryCodes[code] || "Others 🌍"}:*\n${grouped[code].join("\n")}`;
      }

      await reply(text);
    } catch (e) {
      console.error("Error in joinlist:", e);
      await reply("*Error:* Could not fetch the list of pending join requests. Please try again later.");
    }
  }
}];