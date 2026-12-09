const fs = require('fs'); 
const { sleep } = require('../../../kango/myfunc');
const { generateProfilePicture } = require('@whiskeysockets/baileys');
const isAdmin = require('../../../kango/isAdmin'); // Import once at the top

module.exports = [{
    command: ['antilink'],
    operate: async (context) => {
        const { m, db, from, isCreator, args, mess, command, reply, Kango } = context;

        if (!m.isGroup) return reply("*This command can only be used in group chats.*");
        
        const { isSenderAdmin, isBotAdmin } = await isAdmin(Kango, m.chat, m.sender, m);
        if (!isBotAdmin) return reply("*I need to be an admin to manage antilink settings.*");
        if (!isSenderAdmin && !isCreator) return reply("*Only group admins can use this command.*");

        if (args.length < 2) {
            return reply(`*Usage:*\n.antilink <delete/kick> <on/off>\n\n*Examples:*\n.antilink delete on\n.antilink kick off`);
        }

        const mode = args[0].toLowerCase();
        const state = args[1].toLowerCase();

        if (!["delete", "kick"].includes(mode)) {
            return reply("*Invalid mode! Use either 'delete' or 'kick'.*");
        }

        if (!["on", "off"].includes(state)) {
            return reply("*Invalid state! Use either 'on' or 'off'.*");
        }

        // Initialize chat data if it doesn't exist
        if (!db.data.chats[from]) {
            db.data.chats[from] = {};
        }

        if (state === "on") {
            if (mode === "delete") {
                db.data.chats[from].antilink = true;
                db.data.chats[from].antilinkkick = false;
                reply(`*✅ Anti-link delete mode enabled!*\nMessages with links will be automatically deleted.`);
            } else if (mode === "kick") {
                db.data.chats[from].antilink = false;
                db.data.chats[from].antilinkkick = true;
                reply(`*✅ Anti-link kick mode enabled!*\nUsers sharing links will be kicked from the group.`);
            }
        } else {
            db.data.chats[from].antilink = false;
            db.data.chats[from].antilinkkick = false;
            reply(`*✅ Anti-link protection disabled!*`);
        }
        
        // Save the database
        await db.write();
    }
}];