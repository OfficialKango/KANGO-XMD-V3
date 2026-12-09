const fs = require('fs'); 
const { sleep } = require('../../../kango/myfunc');
const { generateProfilePicture } = require('@whiskeysockets/baileys');
const isAdmin = require('../../../kango/isAdmin'); // Import once at the top

module.exports = [{
    command: ['add'],
    operate: async (context) => {
        const { m, mess, text, Kango, reply } = context;
        
        // Check if it's a group
        if (!m.isGroup) return reply(mess.group);
        
        // Check if user is admin
        const { isSenderAdmin, isBotAdmin } = await isAdmin(Kango, m.chat, m.sender, m);
        if (!isBotAdmin) return reply("⚠️ Bot needs to be admin!");
        if (!isSenderAdmin) return reply("❌ Only admins can use this command.");

        // Get the number to add
        let numberToAdd;
        if (m.quoted) {
            numberToAdd = m.quoted.sender;
        } else if (text) {
            // Extract numbers from text and format properly
            const numbers = text.match(/\d+/g);
            if (!numbers || numbers.length === 0) {
                return reply("❌ Please provide a valid phone number.\nExample: .add 233509977126");
            }
            numberToAdd = numbers.join('') + "@s.whatsapp.net";
        } else {
            return reply("❌ Please provide a phone number or quote a message.\nExample: .add 233509977126");
        }

        try {
            // Add the user to the group
            await Kango.groupParticipantsUpdate(m.chat, [numberToAdd], "add");
            reply(`✅ Successfully added ${numberToAdd.split('@')[0]} to the group!`);
        } catch (error) {
            console.error('Add command error:', error);
            if (error.message.includes('not authorized')) {
                reply("❌ I don't have permission to add members. Make sure I'm an admin.");
            } else if (error.message.includes('not exist')) {
                reply("❌ This WhatsApp number doesn't exist or isn't registered.");
            } else {
                reply("❌ Failed to add user. They may have privacy settings enabled.");
            }
        }
    }
}];