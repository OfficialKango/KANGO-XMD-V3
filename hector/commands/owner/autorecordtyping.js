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
  command: ['autorecordtyping', 'autorecordtype'],
  operate: async ({ Kango, m, reply, args, prefix, command, isCreator, mess, db, botNumber }) => {
    if (!isCreator) return reply(mess.owner);
    if (args.length < 1) return reply(`Example: ${prefix + command} on/off`);

    const validOptions = ["on", "off"];
    const option = args[0].toLowerCase();

    if (!validOptions.includes(option)) return reply("Invalid option");
    
    db.data.settings[botNumber].autorecordtype = option === "on";
    reply(`Auto-record typing ${option === "on" ? "enabled" : "disabled"} successfully`);
  }
}];