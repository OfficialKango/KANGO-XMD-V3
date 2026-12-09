const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const https = require('https');
const AdmZip = require("adm-zip");
const axios = require("axios");
const { sleep } = require('../../../kango/myfunc');
const { promisify } = require('util');
const { exec } = require('child_process');
const execAsync = promisify(exec);
const { generateProfilePicture } = require('@whiskeysockets/baileys');
const { relayViewOnce } = require('../../../kango/viewonce'); 
const statusModule = require('../../../kango/status');

module.exports = [{
  command: ['delete', 'del'],
  operate: async ({ Kango, m, reply, isCreator, mess }) => {
    if (!isCreator) {
      return reply(mess.owner);
    }

    if (!m.quoted) {
      return reply(`*Please reply to a message you want to delete*`);
    }

    // --- Key for the Quoted Message ---
    if (!m.quoted.fakeObj || !m.quoted.fakeObj.key) {
      console.error("Quoted message key structure is missing:", m.quoted);
      return reply("*Could not retrieve details of the message to delete (quoted). It might be old or an unusual message type.*");
    }

    const quotedKeyInfo = m.quoted.fakeObj.key;

    if (!quotedKeyInfo.remoteJid || !quotedKeyInfo.id) {
        console.error("Essential properties (remoteJid or id) missing in quotedKeyInfo:", quotedKeyInfo);
        return reply("*Error: The quoted message key is incomplete. Cannot delete.*");
    }

    const keyToDeleteQuoted = {
      remoteJid: quotedKeyInfo.remoteJid,
      fromMe: quotedKeyInfo.fromMe,
      id: quotedKeyInfo.id,
      // Participant is typically needed for messages in a group NOT sent by the bot itself.
      // Adapt 'm.isGroup' based on your message object structure.
      participant: (m.isGroup && !quotedKeyInfo.fromMe) ? quotedKeyInfo.participant : undefined,
    };

    // --- Key for the Command Message ---
    // m.key refers to the key of the command message itself (e.g., "!delete")
    const keyToDeleteCommand = m.key;

    if (!keyToDeleteCommand || !keyToDeleteCommand.remoteJid || !keyToDeleteCommand.id) {
        console.error("Essential properties (remoteJid or id) missing in command message key:", keyToDeleteCommand);
        // Don't necessarily stop, as the primary goal is deleting the quoted message
        // but log it. The deletion of command message might fail.
    }


    try {
      // 1. Delete the quoted message
      await Kango.sendMessage(m.chat, { delete: keyToDeleteQuoted });
      // console.log("Successfully sent delete request for quoted message.");

      // 2. Attempt to delete the command message itself
      // This will only work if the bot has permission to delete the user's command message
      // (e.g., bot is admin in a group). It will fail in PMs or if not admin.
      if (keyToDeleteCommand && keyToDeleteCommand.remoteJid && keyToDeleteCommand.id) {
        try {
          await Kango.sendMessage(m.chat, { delete: keyToDeleteCommand });
          // console.log("Successfully sent delete request for command message.");
        } catch (commandDeleteError) {
          console.error("Failed to delete the command message:", commandDeleteError);
          // Optionally, you could inform the user if this specific deletion fails,
          // but it might be noisy. For now, we just log it.
          // The primary deletion (quoted message) was already attempted.
        }
      } else {
        console.warn("Command message key was incomplete, skipping its deletion.");
      }

    } catch (e) {
      console.error("Error during delete operation (likely quoted message):", e);
      reply("*An error occurred while trying to delete the quoted message. The bot might not have permission, or the message is too old.*");
    }
  }
}];