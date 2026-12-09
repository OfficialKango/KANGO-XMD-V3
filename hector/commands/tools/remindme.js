const { addReminder } = require("../../../kango/remindme.js");
const { parseTime } = require("../../../kango/timeparser.js");

module.exports = [{
  command: ["remindme", "remind"],
  operate: async ({
    Kango: _0x3fbb3e,
    m: _0x52a939,
    reply: _0x1bde34,
    text: _0x30c487
  }) => {
    await _0x3fbb3e.sendMessage(_0x52a939.chat, {
      react: {
        text: "⏰",
        key: _0x52a939.key
      }
    });

    if (!_0x30c487) {
      await _0x3fbb3e.sendMessage(_0x52a939.chat, {
        react: {
          text: "❌",
          key: _0x52a939.key
        }
      });

      return _0x1bde34(
        `⚠️ *Examples:*\n\n` +
        `• \`remindme 10m Take a break!\`\n` +
        `• \`remindme 2h Check the oven\`\n` +
        `• \`remindme 1d Submit assignment\`\n` +
        `• \`remindme 30d Join meeting\`\n\n` +
        `Supported formats: \`m\`, \`h\`, \`d\``
      );
    }

    const _0x17ab72 = _0x30c487.trim().split(" ");
    const _0x5dfb95 = _0x17ab72.shift();
    const _0x2b2ef1 = _0x17ab72.join(" ").trim();

    const _0x56cc5d = parseTime(_0x5dfb95);
    if (!_0x56cc5d) {
      return _0x1bde34("❌ *Invalid time format.* Use `10m`, `2h`, `1d`, or 30d vacation`.");
    }

    if (!_0x2b2ef1) return _0x1bde34("⏳ *What should I remind you about?*");

    await addReminder(
      _0x52a939.chat,
      _0x2b2ef1,
      _0x56cc5d,
      (r) => _0x3fbb3e.sendMessage(r.chat, { text: `⏰ Reminder:\n${r.message}` })
    );

    const _0x37fc9c = new Date(_0x56cc5d).toLocaleString("en-GB", {
      timeZone: "Africa/Lagos", // adjust to your user base
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false
    });

    const _0xeta = (() => {
      const ms = _0x56cc5d - Date.now();
      const s = Math.floor((ms / 1000) % 60);
      const m = Math.floor((ms / (1000 * 60)) % 60);
      const h = Math.floor((ms / (1000 * 60 * 60)) % 24);
      const d = Math.floor(ms / (1000 * 60 * 60 * 24));
      return `${d ? `${d}d ` : ""}${h ? `${h}h ` : ""}${m ? `${m}m ` : ""}${s ? `${s}s` : ""}`.trim();
    })();

    _0x1bde34(`✅ Reminder set for:\n⏰ *${_0x37fc9c}*\n⏳ In: *${_0xeta}*\n📌 *${_0x2b2ef1}*`);
  }
}];
