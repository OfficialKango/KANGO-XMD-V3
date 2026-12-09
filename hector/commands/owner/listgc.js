const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const https = require('https');
const AdmZip = require("adm-zip");
const axios = require("axios");
const { sleep } = require('../../../kango/myfunc');
const { promisify } = require('util');
const { exec } = require('child_process');
const execAsync = promisify(exec);
const { generateProfilePicture } = require('@whiskeysockets/baileys');
const { relayViewOnce } = require('../../../kango/viewonce'); 
const statusModule = require('../../../kango/status');
const { getIdentityDisplay } = require('../../../kango/isAdmin');

module.exports = [{
  command: ["listgc", "listgrup"],
  operate: async _0x5e2413 => {
    const {
      reply,
      isCreator,
      mess,
      Kango
    } = _0x5e2413;

    if (!isCreator) return reply(mess.owner);

    try {
      const data = await Kango.groupFetchAllParticipating();
      const groups = Object.values(data);
      let teks = `*乂 List of All Group Chats*\n\n`;
      teks += `*Total Groups:* ${groups.length}\n`;

      for (const g of groups) {
        const groupJid = g.id;
        let groupLink = "*Invite Link:* _Bot not admin_";

        try {
          const inviteCode = await Kango.groupInviteCode(groupJid);
          groupLink = `https://chat.whatsapp.com/${inviteCode}`;
        } catch (e) {
          // Bot not admin or error fetching link
        }

        const creator = g.subjectOwner ? await getIdentityDisplay(Kango, g.subjectOwner) : null;
        teks += `\n━━━━━━━━━━━━━━━
*Group Name:* ${g.subject}
*Group ID:* \`\`\`${groupJid}\`\`\`
*Members:* ${g.participants.length}
*Status:* ${g.announce ? "Admin Only" : "Open"}
*Creator:* ${creator ? creator.label : "Left"}
${groupLink}`;
      }

      return reply(teks);
    } catch (e) {
      return reply("❌ Error listing groups.");
    }
  }
}];