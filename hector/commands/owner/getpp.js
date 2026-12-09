module.exports = [{
  command: ["getpp"],
  operate: async ({ Kango, m, reply, prefix }) => {
    const startedAt = Date.now();
    const stage = (name, details = {}) => console.log('[KANGO-GETPP-DIAG]', JSON.stringify({ stage: name, elapsedMs: Date.now() - startedAt, ...details }));
    stage('command-enter', {
      hasQuote: !!m.quoted,
      hasMentions: !!m.mentionedJid?.length,
      quoteSenderType: m.quoted?.sender?.split('@').pop() || null,
      quoteMessageType: m.quoted?.mtype || null,
      chatType: m.chat?.split('@').pop() || null
    });

    try {
      await Kango.sendMessage(m.chat, { react: { text: "📸", key: m.key } });
      stage('reaction-sent');

      if (!m.quoted && (!m.mentionedJid || m.mentionedJid.length === 0)) {
        stage('missing-target');
        await Kango.sendMessage(m.chat, { react: { text: "❓", key: m.key } });
        return reply(`Reply to someone's message or tag a user with ${prefix}getpp`);
      }

      const requestedJid = m.quoted ? m.quoted.sender : m.mentionedJid[0];
      if (typeof requestedJid !== 'string' || !requestedJid.includes('@')) {
        throw new Error('Could not determine a valid target WhatsApp JID.');
      }
      stage('target-resolved', { jidType: requestedJid.split('@').pop() });

      let phoneJid = null;
      if (requestedJid.endsWith('@lid')) {
        const lidMapping = Kango.signalRepository?.lidMapping;
        stage('lid-mapping-start', { resolverAvailable: typeof lidMapping?.getPNForLID === 'function' });
        if (lidMapping?.getPNForLID) {
          try {
            phoneJid = await lidMapping.getPNForLID(requestedJid);
            stage('lid-mapping-finished', { mapped: typeof phoneJid === 'string', mappedType: phoneJid?.split('@').pop() || null });
          } catch (error) {
            stage('lid-mapping-error', { error: error.message });
          }
        }
      }

      let targetJid = phoneJid || requestedJid;
      if (!targetJid.endsWith('@lid') && Kango.decodeJid) targetJid = Kango.decodeJid(targetJid);
      stage('profile-lookup-start', { targetType: targetJid.split('@').pop(), usedLidMapping: !!phoneJid });

      let profilePicUrl = null;
      const lookup = async (jid, label, pictureType) => {
        const lookupStarted = Date.now();
        stage(`${label}-request`, { jidType: jid.split('@').pop(), pictureType, timeoutMs: 12000 });
        try {
          // Baileys accepts timeoutMs as its third argument. Previously this
          // call could wait indefinitely, leaving the command apparently stuck.
          const url = await Kango.profilePictureUrl(jid, pictureType, 12000);
          stage(`${label}-response`, { foundUrl: typeof url === 'string' && url.length > 0, durationMs: Date.now() - lookupStarted });
          return typeof url === 'string' && url.length > 0 ? url : null;
        } catch (error) {
          stage(`${label}-error`, { durationMs: Date.now() - lookupStarted, error: error.message });
          return null;
        }
      };

      profilePicUrl = await lookup(targetJid, 'primary-image-profile-lookup', 'image');
      if (!profilePicUrl) profilePicUrl = await lookup(targetJid, 'primary-preview-profile-lookup', 'preview');
      if (!profilePicUrl && requestedJid !== targetJid) {
        profilePicUrl = await lookup(requestedJid, 'original-lid-image-profile-lookup', 'image');
        if (!profilePicUrl) profilePicUrl = await lookup(requestedJid, 'original-lid-preview-profile-lookup', 'preview');
      }

      if (!profilePicUrl) {
        stage('no-profile-url');
        await Kango.sendMessage(m.chat, { react: { text: "❌", key: m.key } });
        return reply("WhatsApp did not return a profile picture. The diagnostic log now shows whether the lookup timed out, failed, or returned no URL.");
      }

      // Download the profile image ourselves before handing media to Baileys.
      // This avoids Baileys' implicit URL fetch hanging inside sendMessage.
      stage('image-download-start', { urlPresent: true, timeoutMs: 15000 });
      const downloadController = new AbortController();
      const downloadTimer = setTimeout(() => downloadController.abort(), 15000);
      let imageBuffer;
      let imageContentType = null;
      try {
        const imageResponse = await fetch(profilePicUrl, {
          method: 'GET',
          signal: downloadController.signal,
          headers: { 'User-Agent': 'Mozilla/5.0 KANGO-XMD/1.0' }
        });
        imageContentType = imageResponse.headers.get('content-type') || null;
        if (!imageResponse.ok) throw new Error(`Profile image download returned HTTP ${imageResponse.status}`);
        if (imageContentType && !imageContentType.toLowerCase().startsWith('image/')) {
          throw new Error(`Profile image URL returned unexpected content type: ${imageContentType}`);
        }
        const declaredLength = Number(imageResponse.headers.get('content-length') || 0);
        if (declaredLength > 10 * 1024 * 1024) throw new Error('Profile image is larger than 10 MB');
        const imageArrayBuffer = await imageResponse.arrayBuffer();
        if (imageArrayBuffer.byteLength === 0) throw new Error('Profile image download was empty');
        if (imageArrayBuffer.byteLength > 10 * 1024 * 1024) throw new Error('Profile image is larger than 10 MB');
        imageBuffer = Buffer.from(imageArrayBuffer);
        stage('image-download-finished', { bytes: imageBuffer.length, contentType: imageContentType, durationMs: Date.now() - startedAt });
      } finally {
        clearTimeout(downloadTimer);
      }

      stage('image-send-start', { bytes: imageBuffer.length, sendPayload: 'buffer' });
      const sent = await Kango.sendMessage(m.chat, {
        image: imageBuffer,
        mimetype: imageContentType || 'image/jpeg',
        caption: `Profile picture of @${requestedJid.split('@')[0]}`,
        mentions: [requestedJid]
      });
      stage('image-send-finished', { messageIdReturned: !!sent?.key?.id });
      await Kango.sendMessage(m.chat, { react: { text: "✅", key: m.key } });
      stage('completed');
    } catch (error) {
      stage('fatal-error', { error: error.message, stack: error.stack?.split('\n').slice(0, 4).join(' | ') });
      try { await Kango.sendMessage(m.chat, { react: { text: "❌", key: m.key } }); } catch (_) {}
      await reply(`Couldn't fetch or send that profile picture: ${error.message}`);
    }
  }
}];
