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
    command: ['setstatus', 'schedulestatus'],
    operate: async ({ Kango, m, reply, isCreator, mess, args, db }) => {
        if (!isCreator) return reply(mess.owner);
        
        const text = args.join(' ');
        if (!text) {
            return reply(`📅 *SCHEDULED STATUS*\n\nUsage:\n• .setstatus daily HH:MM text\n• .setstatus weekly DAY HH:MM text\n• .setstatus interval Xh/Xm text`);
        }
        
        try {
            const { statusId, statusData } = await statusModule.scheduleStatus(Kango, m, text, db);
            
            if (!db.data.scheduledStatuses) db.data.scheduledStatuses = {};
            db.data.scheduledStatuses[statusId] = statusData;
            
            let scheduleDesc = '';
            if (statusData.schedule.type === 'daily') scheduleDesc = `Every day at ${statusData.schedule.time}`;
            else if (statusData.schedule.type === 'weekly') {
                const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
                scheduleDesc = `Every ${days[statusData.schedule.day]} at ${statusData.schedule.time}`;
            } else if (statusData.schedule.type === 'interval') {
                scheduleDesc = `Every ${statusData.schedule.value} ${statusData.schedule.unit === 'h' ? 'hour(s)' : 'minute(s)'}`;
            }
            
            await reply(`✅ *STATUS SCHEDULED*\n\n📅 Schedule: ${scheduleDesc}\n📝 Content: ${statusData.content || '(Media only)'}`);
        } catch (error) {
            console.error('Schedule status error:', error);
            return reply(error.message);
        }
    }
}];