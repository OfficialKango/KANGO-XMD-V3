const { downloadMediaMessage, prepareWAMessageMedia, generateWAMessageFromContent } = require('@whiskeysockets/baileys');
const { addMappedJidVariants, participantMatches } = require('../../../kango/isAdmin');

function isParticipantAdmin(participant) {
  return participant && (participant.admin === 'admin' || participant.admin === 'superadmin');
}

async function senderCanPost(Kango, m, isCreator) {
  if (isCreator) return true;

  try {
    const metadata = await Kango.groupMetadata(m.chat);
    const senderId = m.sender || m.participant || m.key?.participant;
    const senderCandidates = new Set();
    await addMappedJidVariants(Kango, senderCandidates, senderId);
    const sender = (metadata?.participants || []).find(participant => participantMatches(participant, senderCandidates));
    return isParticipantAdmin(sender);
  } catch (error) {
    console.error('[gstatus] group permission check failed:', error.message);
    return false;
  }
}

function unwrapStatusMedia(message) {
  return message?.viewOnceMessage?.message
    || message?.viewOnceMessageV2?.message
    || message?.viewOnceMessageV2Extension?.message
    || message;
}

async function postGroupStatus(Kango, m, query) {
  const text = (query || '').trim();
  const quotedInfo = m.msg?.contextInfo || m.message?.extendedTextMessage?.contextInfo;
  const quotedMessage = quotedInfo?.quotedMessage;
  const qMsg = unwrapStatusMedia(quotedMessage);
  const hasQuoted = !!quotedMessage;
  const isImage = !!qMsg?.imageMessage;
  const isVideo = !!qMsg?.videoMessage;
  const isAudio = !!qMsg?.audioMessage;
  const hasMedia = hasQuoted && (isImage || isVideo || isAudio);

  if (!text && !hasMedia) {
    await Kango.sendMessage(m.chat, {
      text: 'Usage: .gstatus <text> or reply to an image, video, or audio message.'
    }, { quoted: m });
    return;
  }

  if (hasMedia) {
    const targetMessage = {
      key: {
        remoteJid: m.chat,
        id: quotedInfo.stanzaId,
        participant: quotedInfo.participant,
      },
      message: qMsg,
    };

    const raw = await downloadMediaMessage(targetMessage, 'buffer', {}, {
      logger: undefined,
      reuploadRequest: Kango.updateMediaMessage,
    });

    let mediaContent;
    if (isImage) {
      mediaContent = { image: raw, caption: text || undefined };
    } else if (isVideo) {
      mediaContent = { video: raw, caption: text || undefined, gifPlayback: false };
    } else {
      const mime = qMsg.audioMessage.mimetype || 'audio/mpeg';
      mediaContent = { audio: raw, mimetype: mime, ptt: true };
    }

    const prepared = await prepareWAMessageMedia(mediaContent, {
      upload: Kango.waUploadToServer,
    });
    const innerKey = isImage ? 'imageMessage' : isVideo ? 'videoMessage' : 'audioMessage';
    const groupStatus = generateWAMessageFromContent(
      m.chat,
      { groupStatusMessageV2: { message: { [innerKey]: prepared[innerKey] } } },
      { userJid: Kango.user.id, timestamp: new Date() }
    );

    await Kango.relayMessage(m.chat, groupStatus.message, { messageId: groupStatus.key.id });
    await Kango.sendMessage(m.chat, { text: 'Media status posted to group.' });
    return;
  }

  const built = {
    groupStatusMessageV2: {
      message: {
        extendedTextMessage: {
          text,
          textArgb: 0xFFFFFFFF,
          backgroundArgb: 0xFF121212,
          font: 5,
          previewType: 0,
          contextInfo: {
            forwardingScore: 0,
            featureEligibilities: {
              canBeReshared: true,
              canReceiveMultiReact: true,
            },
            statusSourceType: 4,
            statusAttributions: [{ type: 10 }],
            statusAudienceMetadata: { audienceType: 1 },
          },
          inviteLinkGroupTypeV2: 0,
        },
      },
    },
  };

  const messageId = typeof Kango.generateMessageTag === 'function'
    ? Kango.generateMessageTag()
    : String(Date.now());
  await Kango.relayMessage(m.chat, built, { messageId });
  await Kango.sendMessage(m.chat, { text: 'Status posted to group.' });
}

module.exports = [{
  command: ['gstatus'],
  desc: 'Post a text or media status update in the current group',
  category: 'group',
  operate: async ({ Kango, m, q, isCreator, reply }) => {
    const isGroup = Boolean(m.isGroup || String(m.chat || '').endsWith('@g.us'));
    if (!isGroup) {
      return reply('This command only works inside a group.');
    }

    if (!(await senderCanPost(Kango, m, isCreator))) {
      return reply('Only the bot owner or a group admin can use this command.');
    }

    try {
      await postGroupStatus(Kango, m, q);
    } catch (error) {
      console.error('[gstatus] failed:', error);
      await reply('Failed to post group status. Please try again.');
    }
  },
}];
