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
    command: ['liststatus', 'statuslist'],
    operate: async ({ Kango, m, reply, isCreator, mess, db }) => {
        if (!isCreator) return reply(mess.owner);
        
        try {
            const listText = statusModule.listScheduledStatuses(db);
            return reply(listText);
        } catch (error) {
            console.error('List status error:', error);
            return reply(error.message);
        }
    }
}];