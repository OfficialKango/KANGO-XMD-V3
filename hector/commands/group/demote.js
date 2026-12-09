const fs = require('fs'); 
const { sleep } = require('../../../kango/myfunc');
const { generateProfilePicture } = require('@whiskeysockets/baileys');
const isAdmin = require('../../../kango/isAdmin');
const { addMappedJidVariants, participantMatches } = isAdmin;

module.exports = [{
    command: ['demote'],
    operate: async (context) => {
        const { m, mess, text, quoted, Kango, reply } = context;
        
        if (!m.isGroup) return reply(mess.group);
        
        // Check admin permissions
        const { isSenderAdmin, isBotAdmin } = await isAdmin(Kango, m.chat, m.sender, m);
        if (!isBotAdmin) return reply("⚠️ Bot needs to be admin!");
        if (!isSenderAdmin) return reply("❌ Only admins can use this command.");

        // Get the user to demote
        let userToDemote;
        if (m.mentionedJid && m.mentionedJid.length > 0) {
            userToDemote = m.mentionedJid[0];
        } else if (m.quoted) {
            userToDemote = m.quoted.sender;
        } else if (text) {
            // Extract number from text
            const number = text.replace(/[^0-9]/g, "");
            if (!number) {
                return reply("❌ Please provide a valid phone number, mention someone, or quote their message.\nExample: .demote 233509977126");
            }
            userToDemote = number + "@s.whatsapp.net";
        } else {
            return reply("❌ Please mention someone, quote their message, or provide a phone number to demote.");
        }

        try {
            // Check if user is in the group and is an admin
            const groupMetadata = await Kango.groupMetadata(m.chat);
            const targetCandidates = new Set();
            await addMappedJidVariants(Kango, targetCandidates, userToDemote);
            const participant = groupMetadata.participants.find(p => participantMatches(p, targetCandidates));

            if (!participant) {
                return reply("❌ User not found in this group.");
            }
            
            if (!participant.admin) {
                return reply("❌ User is not an admin, so cannot be demoted.");
            }

            // Check owner using the actual PN/LID mapping as well as the role flag.
            const ownerCandidates = new Set();
            await addMappedJidVariants(Kango, ownerCandidates, groupMetadata.owner);
            if (participant.admin === 'superadmin' || participantMatches(participant, ownerCandidates)) {
                return reply("❌ Cannot demote the group owner.");
            }

            // Use the exact participant JID returned by group metadata (PN or LID).
            userToDemote = participant.id || userToDemote;
            await Kango.groupParticipantsUpdate(m.chat, [userToDemote], "demote");
            reply(`✅ Successfully demoted @${userToDemote.split('@')[0]} from admin!`, {
                mentions: [userToDemote]
            });
            
        } catch (error) {
            console.error('Demote command error:', error);
            if (error.message.includes('not authorized')) {
                reply("❌ I don't have permission to demote members. Make sure I'm an admin.");
            } else if (error.message.includes('not in group')) {
                reply("❌ User is not in this group.");
            } else {
                reply("❌ Failed to demote user. Please try again.");
            }
        }
    }
}];