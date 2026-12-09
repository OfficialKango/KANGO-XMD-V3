const fs = require('fs'); 
const { sleep } = require('../../../kango/myfunc');
const { generateProfilePicture } = require('@whiskeysockets/baileys');
const isAdmin = require('../../../kango/isAdmin');
const { addMappedJidVariants, participantMatches } = isAdmin;

module.exports = [{
  command: ["kickall"],
  operate: async ({ Kango, m, reply, participants, isCreator }) => {
    if (!m.isGroup) return reply("❌ *This command is for group chats only!*");
    
    const { isSenderAdmin, isBotAdmin } = await isAdmin(Kango, m.chat, m.sender, m);
    if (!isBotAdmin) return reply("❌ *I need to be admin to remove members!*");
    if (!isSenderAdmin && !isCreator) return reply("❌ *Only group admins can use this command!*");

    // Compare sender/bot through actual PN-LID mappings, never local-part guesses.
    const senderCandidates = new Set();
    const botCandidates = new Set();
    await addMappedJidVariants(Kango, senderCandidates, m.sender);
    await addMappedJidVariants(Kango, botCandidates, Kango.user?.id);
    await addMappedJidVariants(Kango, botCandidates, Kango.user?.lid);

    const usersToKick = participants
      .filter(p =>
        !p.admin &&
        !participantMatches(p, senderCandidates) &&
        !participantMatches(p, botCandidates)
      )
      .map(p => p.id);

    if (usersToKick.length === 0) return reply("⚠️ *No members to remove.*");

    await Kango.groupParticipantsUpdate(m.chat, usersToKick, "remove");
    await reply(`✅ *Removed ${usersToKick.length} member(s).*`);
  }
}];