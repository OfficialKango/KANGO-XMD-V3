const fs = require('fs'); 
const { sleep } = require('../../../kango/myfunc');
const { generateProfilePicture } = require('@whiskeysockets/baileys');
const isAdmin = require('../../../kango/isAdmin');
const { addMappedJidVariants, participantMatches } = isAdmin;

module.exports = [{
  command: ["kickcode"],
  desc: "Kick members by country code(s). Example: .kickcode 233 234",
  operate: async ({ Kango, m, text, reply, participants, isCreator }) => {
    if (!m.isGroup) return reply("❌ *This command is for group chats only!*");

    const codes = text.split(" ").filter(code => /^\d+$/.test(code));

    if (!codes.length) {
      return reply("⚠️ *Provide one or more country codes to remove members.*\n\nExample: .kickcode 233 234 62");
    }
    
    const { isSenderAdmin, isBotAdmin } = await isAdmin(Kango, m.chat, m.sender, m);
    if (!isBotAdmin) return reply("❌ *I need to be admin to remove members!*");
    if (!isSenderAdmin && !isCreator) return reply("❌ *Only group admins can use this command!*");

    const senderCandidates = new Set();
    const botCandidates = new Set();
    await addMappedJidVariants(Kango, senderCandidates, m.sender);
    await addMappedJidVariants(Kango, botCandidates, Kango.user?.id);
    await addMappedJidVariants(Kango, botCandidates, Kango.user?.lid);

    const usersToKick = [];
    for (const participant of participants) {
      if (participant.admin ||
          participantMatches(participant, senderCandidates) ||
          participantMatches(participant, botCandidates)) continue;

      let phoneJid = participant.phoneNumber || participant.phone ||
        (participant.id?.endsWith('@s.whatsapp.net') ? participant.id : null);
      if (!phoneJid && participant.id?.endsWith('@lid')) {
        try {
          phoneJid = await Kango.signalRepository?.lidMapping?.getPNForLID(participant.id);
        } catch (error) {
          console.warn('[KANGO-KICKCODE] Could not resolve participant LID:', error.message);
        }
      }
      const number = String(phoneJid || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
      if (number && codes.some(code => number.startsWith(code))) usersToKick.push(participant.id);
    }

    if (!usersToKick.length) return reply("⚠️ *No matching members found to remove.*");

    for (const id of usersToKick) {
      await Kango.groupParticipantsUpdate(m.chat, [id], "remove").catch(() => {});
    }

    await reply(`✅ *Removed ${usersToKick.length} member(s) with code(s): ${codes.join(", ")}*`);
  }
}];