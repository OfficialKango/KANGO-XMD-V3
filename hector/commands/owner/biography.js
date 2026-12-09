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
  command: ["biography"],
  operate: async ({
    Kango: _0x56a354,
    m: _0x4303a2,
    reply: _0x5aafa4,
    text: _0x32bfab
  }) => {
    const biography = `
      *About the Developer:*

      
Hello, I am Hector Manuel, the developer behind this bot. I have a deep passion for programming and AI development, which has driven my journey in creating innovative solutions for users. I specialize in developing chatbots, automating tasks, and leveraging AI to enhance user experiences.

*Key Highlights:*

Self-taught developer with expertise in AI and machine learning.

Focused on building intelligent bots, web applications, and automation tools.

Enthusiastic about solving complex problems and contributing to open-source communities.


*Fun Facts:*

My go-to programming language is JavaScript, though I enjoy working with Python as well.

Automation is my passion—transforming mundane tasks into seamless processes.

When I’m not coding, I’m exploring new technologies and constantly expanding my skill set.


Thank you for using this bot! I hope you find its features helpful and enjoy the experience.

> You Can Recommend Me To Your Sister😂😂 

*Connect with Me:*

Telegram: https://t.me/official_kango

YouTube: https://youtube.com/@official_manuel

Email: officialkango73@gmail.com
      
    `;

    // Image URL or file path
    const imageUrl = "https://i.imgur.com/JhlUTaM.jpeg";  // Replace with your image URL

    // Send the biography and the image together
    await _0x56a354.sendMessage(_0x4303a2.chat, {
      text: biography
    });

    // Send the image separately
    await _0x56a354.sendMessage(_0x4303a2.chat, {
      image: { url: imageUrl }, // If you have the image URL
      caption: "*🌹Here's a picture of the creator!🌹*"
    });
  }
}];