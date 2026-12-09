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
    command: ['delstatus', 'deletestatus'],
    operate: async ({ Kango, m, reply, isCreator, mess, args, db }) => {
        if (!isCreator) return reply(mess.owner);
        
        if (!args[0]) return reply("*Please provide the status number!*\n\n_Use .liststatus to see the list_");
        
        const num = parseInt(args[0]);
        if (isNaN(num) || num < 1) return reply("*Please provide a valid number!*");
        
        try {
            const result = statusModule.deleteScheduledStatus(db, num);
            return reply(result);
        } catch (error) {
            console.error('Delete status error:', error);
            return reply(error.message);
        }
    }
}];