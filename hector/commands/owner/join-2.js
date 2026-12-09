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
  command: ["join"],
  operate: async ({
    Kango: _0x16a3ee,
    m: _0xcc04be,
    reply: _0x3aabb6,
    isCreator: _0x3e6ceb,
    mess: _0x23ff01,
    args: _0x4750ac,
    text: _0x3303c9,
    isUrl: _0x143fb9
  }) => {
    // React with a handshake emoji to indicate joining
    await _0x16a3ee.sendMessage(_0xcc04be.chat, {
      react: {
        text: "🤝",
        key: _0xcc04be.key
      }
    });

    if (!_0x3e6ceb) {
      await _0x16a3ee.sendMessage(_0xcc04be.chat, {
        react: {
          text: "❌",
          key: _0xcc04be.key
        }
      });
      return _0x3aabb6(_0x23ff01.owner);
    }
    if (!_0x3303c9) {
      await _0x16a3ee.sendMessage(_0xcc04be.chat, {
        react: {
          text: "❓",
          key: _0xcc04be.key
        }
      });
      return _0x3aabb6("Enter group link");
    }
    if (!_0x143fb9(_0x4750ac[0]) && !_0x4750ac[0].includes("whatsapp.com")) {
      await _0x16a3ee.sendMessage(_0xcc04be.chat, {
        react: {
          text: "🔗", // Or "🚫" for invalid link
          key: _0xcc04be.key
        }
      });
      return _0x3aabb6("Invalid link");
    }
    try {
      const _0x3ecaf1 = _0x4750ac[0].split("https://chat.whatsapp.com/")[1];
      await _0x16a3ee.groupAcceptInvite(_0x3ecaf1);
      await _0x16a3ee.sendMessage(_0xcc04be.chat, {
        react: {
          text: "✅",
          key: _0xcc04be.key
        }
      });
      _0x3aabb6("Joined successfully");
    } catch {
      await _0x16a3ee.sendMessage(_0xcc04be.chat, {
        react: {
          text: "⚠️", // Or "❌" for failure
          key: _0xcc04be.key
        }
      });
      _0x3aabb6("Failed to join group");
    }
  }
}];