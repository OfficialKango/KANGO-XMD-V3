const fs = require('fs'); 
const { sleep } = require('../../../kango/myfunc');
const { generateProfilePicture } = require('@whiskeysockets/baileys');
const isAdmin = require('../../../kango/isAdmin');
const { getIdentityDisplay } = isAdmin;

module.exports = [{
    command: ['userid', 'userjid'],
    operate: async (context) => {
        const { m, mess, Kango, reply } = context;
        
        if (!m.isGroup) return reply(mess.group);
        
        // Check admin permissions
        const { isSenderAdmin, isBotAdmin } = await isAdmin(Kango, m.chat, m.sender, m);
        if (!isBotAdmin) return reply("⚠️ Bot needs to be admin!");
        if (!isSenderAdmin) return reply("❌ Only admins can use this command.");

        try {
            const groupMetadata = await Kango.groupMetadata(m.chat);
            const participants = groupMetadata.participants;
            
            if (!participants || participants.length === 0) {
                return reply("❌ No participants found in this group.");
            }

            let text = `📋 *Group Members: ${groupMetadata.subject}*\n\n`;
            const mentions = [];
            let count = 1;
            let unavailableCount = 0;

            for (const member of participants) {
                const identity = await getIdentityDisplay(Kango, member.id || member.jid || member.lid, member);
                text += `*${count}.* ${identity.label}\n`;
                if (identity.mentionJid) mentions.push(identity.mentionJid);
                if (!identity.available) unavailableCount++;
                count++;
            }

            text += `\n📊 Total Members: ${participants.length}`;
            if (unavailableCount) text += `\n🔒 Numbers hidden by WhatsApp privacy: ${unavailableCount}`;

            // Send as a message (split if too long)
            if (text.length > 4096) {
                // If too long, send in parts
                const parts = [];
                let currentPart = '';
                const lines = text.split('\n');
                
                for (const line of lines) {
                    if ((currentPart + line + '\n').length > 4096) {
                        parts.push(currentPart);
                        currentPart = line + '\n';
                    } else {
                        currentPart += line + '\n';
                    }
                }
                if (currentPart) parts.push(currentPart);
                
                for (let i = 0; i < parts.length; i++) {
                    await Kango.sendMessage(m.chat, { text: `*Part ${i + 1}/${parts.length}*\n\n${parts[i]}`, mentions }, { quoted: m });
                    await sleep(500); // Small delay between messages
                }
            } else {
                await Kango.sendMessage(m.chat, { text, mentions }, { quoted: m });
            }
            
        } catch (error) {
            console.error('UserID command error:', error);
            reply("❌ Failed to fetch user IDs. Please try again.");
        }
    }
}];