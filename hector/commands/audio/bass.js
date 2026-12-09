const fs = require('fs');
const { exec } = require('child_process');
const { getRandom } = require('../../../kango/myfunc');

const processAudio = async ({ Kango, m, reply, prefix, command, filter }) => {
  try {
    const quoted = m.quoted ? m.quoted : null;
    const mime = quoted?.mimetype || "";

    if (!quoted || !/audio/.test(mime)) {
      return reply(`Reply to an *audio file* with *${prefix + command}* to modify it.`);
    }

    const mediaPath = await Kango.downloadAndSaveMediaMessage(quoted);
    const outputPath = getRandom('.mp3');

    exec(`ffmpeg -i ${mediaPath} ${filter} ${outputPath}`, (error) => {
      fs.unlinkSync(mediaPath);
      if (error) return reply(error.toString());

      const audioBuffer = fs.readFileSync(outputPath);
      Kango.sendMessage(m.chat, { audio: audioBuffer, mimetype: 'audio/mpeg' }, { quoted: m });
      fs.unlinkSync(outputPath);
    });
  } catch (err) {
    reply(err.toString());
  }
};

module.exports = [{
    command: ['bass'],
    operate: async ({ Kango, m, reply, prefix, command }) => {
      await processAudio({ Kango, m, reply, prefix, command, filter: "-af equalizer=f=54:width_type=o:width=2:g=20" });
    }
  }];