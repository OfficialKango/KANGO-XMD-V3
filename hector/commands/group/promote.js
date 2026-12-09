const fs = require('fs'); 
const { sleep } = require('../../../kango/myfunc');
const { generateProfilePicture } = require('@whiskeysockets/baileys');
const isAdmin = require('../../../kango/isAdmin');
const { addMappedJidVariants, participantMatches } = isAdmin;

module.exports = [{
    command: ['promote'],
    operate: async (context) => {
        const { m, mess, text, quoted, Kango, reply } = context;
        
        if (!m.isGroup) return reply(mess.group);
        
        // Check admin permissions
        const { isSenderAdmin, isBotAdmin } = await isAdmin(Kango, m.chat, m.sender, m);
        if (!isBotAdmin) return reply("⚠️ Bot needs to be admin!");
        if (!isSenderAdmin) return reply("❌ Only admins can use this command.");

        // Get the user to promote
        let userToPromote;
        if (m.mentionedJid && m.mentionedJid.length > 0) {
            userToPromote = m.mentionedJid[0];
        } else if (m.quoted) {
            userToPromote = m.quoted.sender;
        } else if (text) {
            // Extract number from text
            const number = text.replace(/[^0-9]/g, "");
            if (!number) {
                return reply("❌ Please provide a valid phone number, mention someone, or quote their message.\nExample: .promote 233509977126");
            }
            userToPromote = number + "@s.whatsapp.net";
        } else {
            return reply("❌ Please mention someone, quote their message, or provide a phone number to promote.");
        }

        try {
            // Check if user is already admin
            const groupMetadata = await Kango.groupMetadata(m.chat);
            const targetCandidates = new Set();
            await addMappedJidVariants(Kango, targetCandidates, userToPromote);
            const participant = groupMetadata.participants.find(p => participantMatches(p, targetCandidates));

            if (!participant) {
                return reply("❌ User not found in this group.");
            }
            
            if (participant.admin) {
                return reply("❌ User is already an admin.");
            }

            // Use the exact participant JID returned by group metadata (PN or LID).
            userToPromote = participant.id || userToPromote;
            await Kango.groupParticipantsUpdate(m.chat, [userToPromote], "promote");
            reply(`✅ Successfully promoted @${userToPromote.split('@')[0]} to admin!`, {
                mentions: [userToPromote]
            });
            
        } catch (error) {
            console.error('Promote command error:', error);
            if (error.message.includes('not authorized')) {
                reply("❌ I don't have permission to promote members. Make sure I'm an admin.");
            } else if (error.message.includes('not in group')) {
                reply("❌ User is not in this group.");
            } else {
                reply("❌ Failed to promote user. Please try again.");
            }
        }
    }
}];