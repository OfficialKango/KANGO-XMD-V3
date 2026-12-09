const fs = require('fs'); 
const { sleep } = require('../../../kango/myfunc');
const { generateProfilePicture } = require('@whiskeysockets/baileys');
const isAdmin = require('../../../kango/isAdmin');
const { addMappedJidVariants, participantMatches, getIdentityDisplay } = isAdmin;

module.exports = [{
  command: ['tagadmin', 'listadmin', 'admin'],
  operate: async ({ Kango, m, reply, mess, participants, groupMetadata }) => {
    if (!m.isGroup) return reply(mess.group);

    const groupAdmins = participants.filter(p => p.admin);
    if (groupAdmins.length === 0) return reply("*No admins found in this group.*");

    const owner = groupMetadata.owner ||
      groupAdmins.find(p => p.admin === "superadmin")?.id ||
      null;

    const ownerCandidates = new Set();
    if (owner) await addMappedJidVariants(Kango, ownerCandidates, owner);
    const mentions = [];
    const lines = [];
    for (let i = 0; i < groupAdmins.length; i++) {
      const member = groupAdmins[i];
      const identity = await getIdentityDisplay(Kango, member.id || member.jid || member.lid, member);
      if (identity.mentionJid) mentions.push(identity.mentionJid);
      lines.push(`${i + 1}. ${identity.label}${participantMatches(member, ownerCandidates) ? " (Owner)" : ""}`);
    }
    const text = `*Group Admins:*\n\n${lines.join("\n")}`;

    Kango.sendMessage(
      m.chat,
      {
        text,
        mentions,
      },
      { quoted: m }
    );
  }
}];