const fs = require('fs'); 
const { sleep } = require('../../../kango/myfunc');
const { generateProfilePicture } = require('@whiskeysockets/baileys');
const isAdmin = require('../../../kango/isAdmin'); // Import once at the top

module.exports = [{
    command: ['poll'],
    operate: async (context) => {
        const { m, mess, text, prefix, Kango, reply } = context;
        
        if (!m.isGroup) return reply(mess.group);
        
        // Check admin permissions
        const { isSenderAdmin, isBotAdmin } = await isAdmin(Kango, m.chat, m.sender, m);
        if (!isBotAdmin) return reply("⚠️ Bot needs to be admin!");
        if (!isSenderAdmin) return reply("❌ Only admins can use this command.");

        // Parse poll question and options
        let [poll, opt] = text.split("|");
        
        if (!poll || !opt || text.split("|").length < 2) {
            return reply(
                `❌ Please provide a question and at least 2 options separated by |\n\nExample: ${prefix}poll Who is the best player?|Messi,Ronaldo,Neymar`
            );
        }

        let options = [];
        for (let i of opt.split(",")) {
            options.push(i.trim());
        }

        // Validate options
        if (options.length < 2) {
            return reply("❌ Please provide at least 2 options separated by commas.");
        }

        if (options.length > 12) {
            return reply("❌ Maximum 12 options allowed for a poll.");
        }

        try {
            await Kango.sendMessage(m.chat, {
                poll: {
                    name: poll.trim(),
                    values: options,
                },
            });
            reply("✅ Poll created successfully!");
        } catch (error) {
            console.error('Poll command error:', error);
            reply("❌ Failed to create poll. Please try again.");
        }
    }
}];