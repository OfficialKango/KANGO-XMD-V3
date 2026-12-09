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
const { getIdentityDisplay } = require('../../../kango/isAdmin');

module.exports = [{
  command: ["userinfo"],
  operate: async ({ Kango: Matrix, m, reply, prefix }) => {
    if (!m.quoted && (!m.mentionedJid || m.mentionedJid.length === 0)) {
      return reply(`Reply to someone's message or tag a user with ${prefix}userinfo`);
    }

    try {
      const targetUser = m.quoted ? m.quoted.sender : m.mentionedJid[0];
      const identity = await getIdentityDisplay(Matrix, targetUser);
      const resolvedPhoneJid = identity.phoneJid;

      // Try the high-resolution profile image first, then preview as a fallback.
      const lookupJids = [...new Set([resolvedPhoneJid, targetUser].filter(Boolean))];
      let profilePicUrl = null;
      for (const jid of lookupJids) {
        for (const pictureType of ['image', 'preview']) {
          try {
            profilePicUrl = await Matrix.profilePictureUrl(jid, pictureType, 12000);
            if (profilePicUrl) break;
          } catch (_) {}
        }
        if (profilePicUrl) break;
      }

      const userInfoMessage = [
        '*User Info:*',
        '- Contact: ' + identity.label,
        profilePicUrl ? '- Profile Picture: Attached' : '- No Profile Picture'
      ].join('\n');

      let imageBuffer = null;
      if (profilePicUrl) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 15000);
        try {
          const response = await fetch(profilePicUrl, {
            signal: controller.signal,
            headers: { 'User-Agent': 'Mozilla/5.0 KANGO-XMD/1.0' }
          });
          if (!response.ok) throw new Error('Profile image download failed: HTTP ' + response.status);
          const contentType = response.headers.get('content-type') || '';
          if (contentType && !contentType.toLowerCase().startsWith('image/')) {
            throw new Error('Profile image URL returned a non-image response');
          }
          const data = await response.arrayBuffer();
          if (!data.byteLength || data.byteLength > 10 * 1024 * 1024) {
            throw new Error('Profile image is empty or exceeds 10 MB');
          }
          imageBuffer = Buffer.from(data);
        } catch (downloadError) {
          console.warn('[KANGO-USERINFO] Profile image download failed:', downloadError.message);
        } finally {
          clearTimeout(timer);
        }
      }

      if (imageBuffer) {
        await Matrix.sendMessage(m.chat, {
          image: imageBuffer,
          caption: userInfoMessage,
          mentions: identity.mentionJid ? [identity.mentionJid] : []
        });
      } else {
        await Matrix.sendMessage(m.chat, { text: userInfoMessage, mentions: identity.mentionJid ? [identity.mentionJid] : [] });
      }

    } catch (error) {
      console.error("Error fetching user info:", error);
      reply("Couldn't fetch user information. The user might have privacy settings enabled.");
    }
  }
}];