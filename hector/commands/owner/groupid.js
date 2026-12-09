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
  command: ["groupid", "idgc"],
  operate: async ({
    Kango: _0x858a65,
    m: _0x263681,
    reply: _0x52fd2c,
    isCreator: _0x28b98e,
    mess: _0x154c39,
    args: _0x11dc19,
    q: _0x286173
  }) => {
    if (!_0x28b98e) {
      return _0x52fd2c(_0x154c39.owner);
    }
    if (!_0x286173) {
      return _0x52fd2c("Please provide a group link!");
    }
    let _0x3ade33 = _0x11dc19.join(" ");
    let _0x2903f0 = _0x3ade33.split("https://chat.whatsapp.com/")[1];
    if (!_0x2903f0) {
      return _0x52fd2c("Link Invalid");
    }
    _0x858a65.query({
      tag: "iq",
      attrs: {
        type: "get",
        xmlns: "w:g2",
        to: "@g.us"
      },
      content: [{
        tag: "invite",
        attrs: {
          code: _0x2903f0
        }
      }]
    }).then(async _0x186d1c => {
      const _0x5ea06e = "" + (_0x186d1c.content[0].attrs.id ? _0x186d1c.content[0].attrs.id : "undefined");
      _0x52fd2c(_0x5ea06e + "@g.us");
    });
  }
}];