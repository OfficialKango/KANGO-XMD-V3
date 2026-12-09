const googleTTS = require("google-tts-api");
const fs = require("fs");
const path = require("path");
const os = require("os");
const { execFile } = require("child_process");
const { promisify } = require("util");
const execFileAsync = promisify(execFile);

module.exports = [{
  command: ['say', 'tts'],
  operate: async ({ m, args, reply, Kango }) => {
    const text = args.join(" ").trim();
    if (!text) return reply("*Text needed!*");

    let workDir;
    try {
      const ttsData = await googleTTS.getAllAudioBase64(text, {
        lang: "en", slow: false, host: "https://translate.google.com", timeout: 10000,
      });
      if (!ttsData?.length) return reply("*Failed to generate TTS audio.*");

      // A private directory per request prevents concurrent TTS calls overwriting each other.
      workDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), "kango-tts-"));
      const tempFiles = [];
      for (let i = 0; i < ttsData.length; i++) {
        const filePath = path.join(workDir, `part-${i}.mp3`);
        await fs.promises.writeFile(filePath, Buffer.from(ttsData[i].base64, "base64"));
        tempFiles.push(filePath);
      }

      const mergedFile = path.join(workDir, "merged.mp3");
      await execFileAsync("ffmpeg", ["-y", "-i", `concat:${tempFiles.join('|')}`, "-acodec", "copy", mergedFile], { timeout: 120000 });
      const audio = await fs.promises.readFile(mergedFile);
      await Kango.sendMessage(m.chat, {
        audio, mimetype: "audio/mpeg", ptt: true, fileName: "tts_audio.mp3",
      }, { quoted: m });
    } catch (error) {
      console.error("Error in TTS Command:", error);
      await reply("*An error occurred while processing the TTS request.*");
    } finally {
      if (workDir) await fs.promises.rm(workDir, { recursive: true, force: true }).catch(err => console.error("TTS temp cleanup failed:", err));
    }
  }
}];
