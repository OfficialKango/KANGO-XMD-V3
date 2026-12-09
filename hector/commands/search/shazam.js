const { acr } = require('../../../kango/shazam');
const fs = require('fs');
const path = require('path');
const os = require('os');

module.exports = [{
  command: ["shazam"],
  operate: async ({ Kango, m, reply }) => {
    await Kango.sendMessage(m.chat, { react: { text: "🎶", key: m.key } });
    const quoted = m.quoted || m.msg;
    const mimetype = quoted?.mimetype || "";
    if (!quoted || !/audio|video/.test(mimetype)) {
      await Kango.sendMessage(m.chat, { react: { text: "❓", key: m.key } });
      return reply("Reply to an audio or video to identify music.");
    }

    let workDir;
    try {
      const media = await quoted.download();
      if (!media?.length) throw new Error("No media data was downloaded");
      workDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), "kango-shazam-"));
      const extension = (mimetype.split("/")[1] || "bin").replace(/[^a-z0-9.+_-]/gi, "").slice(0, 12) || "bin";
      const mediaPath = path.join(workDir, `source.${extension}`);
      await fs.promises.writeFile(mediaPath, media);
      const result = await acr.identify(await fs.promises.readFile(mediaPath));
      if (result?.status?.code !== 0) throw new Error(result?.status?.msg || "Music not identified");

      const music = result.metadata?.music?.[0];
      if (!music) throw new Error("No music metadata returned");
      const artists = (music.artists || []).map(a => a.name).join(", ") || "Unknown";
      const details = `🎵 *Music Identified!*\n\n*Title:* ${music.title || "Unknown"}\n*Artist(s):* ${artists}\n*Album:* ${music.album?.name || "Unknown"}\n*Release Date:* ${music.release_date || "Unknown"}`;
      await Kango.sendMessage(m.chat, { react: { text: "✅", key: m.key } });
      return reply(details);
    } catch (error) {
      console.error("Shazam command error:", error);
      await Kango.sendMessage(m.chat, { react: { text: "❌", key: m.key } });
      return reply("❌ Unable to identify the music.");
    } finally {
      if (workDir) await fs.promises.rm(workDir, { recursive: true, force: true }).catch(err => console.error("Shazam temp cleanup failed:", err));
    }
  }
}];
