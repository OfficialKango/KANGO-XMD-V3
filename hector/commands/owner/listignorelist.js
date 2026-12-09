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
  command: ['listignorelist'],
  operate: async ({ reply, loadBlacklist }) => {
    let blacklist = loadBlacklist();
    if (blacklist.blacklisted_numbers.length === 0) {
        reply('The ignore list is empty.');
    } else {
        reply(`Ignored users/chats:\n${blacklist.blacklisted_numbers.join('\n')}`);
    }
  }
}];