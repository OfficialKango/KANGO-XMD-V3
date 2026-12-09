const fs = require('fs'); 
const { sleep } = require('../../../kango/myfunc');
const { generateProfilePicture } = require('@whiskeysockets/baileys');
const isAdmin = require('../../../kango/isAdmin');
const { resolvePNJid } = isAdmin;

module.exports = [{
  command: ['vcf'],
  operate: async ({ Kango, m, reply, mess, participants, isCreator, groupMetadata }) => {
    if (!m.isGroup) return reply(mess.group);
    
    const { isSenderAdmin } = await isAdmin(Kango, m.chat, m.sender, m);
    if (!isSenderAdmin && !isCreator) return reply("❌ Only admins can use this command.");

    let cmiggc = await Kango.groupMetadata(m.chat);
    let vcard = "";
    let noPort = 0;
    let hiddenCount = 0;
    for (const participant of cmiggc.participants) {
      const phoneJid = participant.phoneNumber ||
        (participant.id && participant.id.endsWith('@s.whatsapp.net')
          ? participant.id
          : await resolvePNJid(Kango, participant.id));
      const number = String(phoneJid || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
      if (!number) {
        hiddenCount++;
        continue;
      }
      vcard += 'BEGIN:VCARD\nVERSION:3.0\nFN:[' + (noPort + 1) + '] +' + number +
        '\nTEL;type=CELL;type=VOICE;waid=' + number + ':+' + number + '\nEND:VCARD\n';
      noPort++;
    }
    let nmfilect = "./contacts.vcf";
    reply("\nPlease wait, saving " + noPort + " contacts (" + hiddenCount + " hidden by WhatsApp privacy)");

    fs.writeFileSync(nmfilect, vcard.trim());
    await sleep(2000);
    Kango.sendMessage(
      m.chat,
      {
        document: fs.readFileSync(nmfilect),
        mimetype: "text/vcard",
        fileName: "Contact.vcf",
        caption: `Successful\n\nGroup: *${cmiggc.subject}*\nContacts: *${noPort}* (Hidden by privacy: *${hiddenCount}*)`,
      },
      { ephemeralExpiration: 86400, quoted: m }
    );
    fs.unlinkSync(nmfilect);
  }
}];