const { getStatusContacts } = require('../../../kango/status');

const CONFIRM_WINDOW_MS = 5 * 60 * 1000;
const MIN_DELAY_MS = 8000;
const MAX_DELAY_MS = 15000;

const pendingBroadcasts = new Map();
const activeBroadcasts = new Set();

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function randomDelay() {
  return MIN_DELAY_MS + Math.floor(Math.random() * (MAX_DELAY_MS - MIN_DELAY_MS + 1));
}

function normalizeJid(value) {
  if (typeof value !== 'string') return null;
  const jid = value.trim().replace(/:[0-9]+@/, '@');
  return /^\\d+@s\\.whatsapp\\.net$/.test(jid) ? jid : null;
}

module.exports = [{
  command: ['broadcast', 'bc'],
  operate: async ({ Kango, m, args = [], reply, isCreator, mess }) => {
    if (!isCreator) return reply(mess?.owner || 'Only the bot owner can manage broadcasts.');

    const sender = normalizeJid(m.sender) || String(m.sender || 'owner');
    const pendingKey = sender + ':' + m.chat;
    const action = String(args[0] || '').toLowerCase();

    if (action === 'cancel') {
      const pending = pendingBroadcasts.get(pendingKey);
      if (!pending) return reply('There is no pending broadcast to cancel.');
      clearTimeout(pending.timer);
      pendingBroadcasts.delete(pendingKey);
      return reply('❎ Broadcast cancelled. No messages were sent.');
    }

    if (action === 'confirm') {
      const pending = pendingBroadcasts.get(pendingKey);
      if (!pending || pending.expiresAt < Date.now()) {
        if (pending) {
          clearTimeout(pending.timer);
          pendingBroadcasts.delete(pendingKey);
        }
        return reply('⌛ The broadcast preview expired. Run *.broadcast Your message* again.');
      }
      if (activeBroadcasts.has(sender)) return reply('A broadcast is already running. Please wait for it to finish.');

      clearTimeout(pending.timer);
      pendingBroadcasts.delete(pendingKey);
      activeBroadcasts.add(sender);

      let sent = 0;
      let failed = 0;
      let skipped = 0;
      const total = pending.recipients.length;

      try {
        await reply('📤 Broadcast started for ' + total + ' cached contact(s). Messages are sent individually with an 8–15 second pause. WhatsApp may still apply restrictions to high-volume messaging.');

        for (let index = 0; index < pending.recipients.length; index++) {
          const jid = pending.recipients[index];
          try {
            await Kango.sendMessage(jid, { text: pending.message });
            sent++;
          } catch (error) {
            failed++;
            console.warn('[BROADCAST] Delivery failed for one cached contact:', error.message);
          }

          if ((index + 1) % 10 === 0 || index + 1 === total) {
            try {
              await Kango.sendMessage(m.chat, {
                text: '📊 Broadcast progress: ' + (index + 1) + '/' + total + '\\n✅ Sent: ' + sent + '\\n⚠️ Failed: ' + failed
              });
            } catch (error) {
              console.warn('[BROADCAST] Could not send progress update:', error.message);
            }
          }

          if (index + 1 < total) await sleep(randomDelay());
        }
      } finally {
        activeBroadcasts.delete(sender);
      }

      return reply('🏁 *Broadcast finished*\\n\\n👥 Cached contacts: ' + total + '\\n✅ Sent: ' + sent + '\\n⚠️ Failed: ' + failed + '\\n⏭️ Skipped: ' + skipped);
    }

    const message = args.join(' ').trim();
    if (!message) {
      return reply(
        '*📢 KANGO-XMD BROADCAST*\\n\\n' +
        'Usage: *.broadcast Your message*\\n' +
        'Confirm: *.broadcast confirm*\\n' +
        'Cancel: *.broadcast cancel*\\n\\n' +
        "Recipients are collected automatically from KANGO-XMD's saved WhatsApp contact cache. No join or leave command is needed."
      );
    }

    let recipients;
    try {
      recipients = await getStatusContacts(Kango);
    } catch (error) {
      console.error('[BROADCAST] Could not collect cached contacts:', error.message);
      return reply('❌ I could not collect the saved WhatsApp contacts right now: ' + error.message);
    }

    const ownJid = normalizeJid(Kango.user?.id);
    recipients = [...new Set((recipients || []).map(normalizeJid).filter(Boolean))]
      .filter(jid => jid !== ownJid)
      .sort();

    if (!recipients.length) return reply('There are no valid cached WhatsApp contacts to broadcast to yet. KANGO-XMD collects contacts as it receives contact updates, messages and group participant information.');

    const existing = pendingBroadcasts.get(pendingKey);
    if (existing) clearTimeout(existing.timer);
    const pending = {
      message,
      recipients,
      expiresAt: Date.now() + CONFIRM_WINDOW_MS,
      timer: null
    };
    pending.timer = setTimeout(() => pendingBroadcasts.delete(pendingKey), CONFIRM_WINDOW_MS);
    pending.timer.unref?.();
    pendingBroadcasts.set(pendingKey, pending);

    return reply(
      '📢 *BROADCAST PREVIEW*\\n\\n' +
      '👥 Cached contacts: ' + recipients.length + '\\n' +
      '📝 Message:\\n' + message + '\\n\\n' +
      '⏱️ Delay: random 8–15 seconds between recipients\\n' +
      '⌛ Preview expires in 5 minutes\\n\\n' +
      'Send *.broadcast confirm* to proceed or *.broadcast cancel* to stop.\\n' +
      '_This sends individual messages to the collected contacts. Delays do not guarantee protection from WhatsApp restrictions._'
    );
  }
}];
