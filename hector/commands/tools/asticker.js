const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const ffmpeg = require('fluent-ffmpeg');
const {
  proto,
  prepareWAMessageMedia,
} = require('@whiskeysockets/baileys');
const { videoToWebp } = require('../../../kango/exif');

const MAX_VIDEO_SECONDS = 15;
const SAVED_AUDIO_TTL = 10 * 60 * 1000;
const savedAudio = new Map();
const PATCH_FLAG = Symbol.for('kango.audioStickerProtoPatched');

function patchAudioStickerProto() {
  const Message = proto.Message;
  if (Message[PATCH_FLAG]) return;

  const originalMessageEncode = Message.encode;
  Message.encode = function encode(message, writer) {
    writer = originalMessageEncode.call(this, message, writer);
    if (message.audioStickerMessage != null) {
      Message.FutureProofMessage.encode(
        message.audioStickerMessage,
        writer.uint32(1074).fork()
      ).ldelim();
    }
    return writer;
  };

  const originalStickerEncode = Message.StickerMessage.encode;
  Message.StickerMessage.encode = function encode(message, writer) {
    writer = originalStickerEncode.call(this, message, writer);
    if (message.audioMessage != null) {
      Message.AudioMessage.encode(
        message.audioMessage,
        writer.uint32(210).fork()
      ).ldelim();
    }
    return writer;
  };

  Message.prototype.audioStickerMessage = null;
  Message.StickerMessage.prototype.audioMessage = null;
  Object.defineProperty(Message, PATCH_FLAG, { value: true });
}

function tempName(ext) {
  return path.join(os.tmpdir(), `kango-asticker-${crypto.randomBytes(8).toString('hex')}.${ext}`);
}

function probeMedia(filePath) {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(filePath, (error, metadata) => {
      if (error) return reject(error);
      resolve(metadata);
    });
  });
}

function convertToOpus(inputPath, outputPath, seconds) {
  return new Promise((resolve, reject) => {
    const command = ffmpeg(inputPath)
      .noVideo()
      .audioCodec('libopus')
      .audioChannels(1)
      .audioFrequency(48000)
      .audioBitrate('64k')
      .outputOptions(['-map_metadata', '-1', '-vn', '-f', 'ogg']);

    if (seconds) command.duration(seconds);

    command
      .on('error', error => reject(new Error(`FFmpeg audio conversion failed: ${error.message}`)))
      .on('end', () => resolve())
      .save(outputPath);
  });
}

async function uploadAudio(Kango, audioPath, seconds) {
  const outputPath = tempName('ogg');
  try {
    await convertToOpus(audioPath, outputPath, seconds);
    const audio = await fs.promises.readFile(outputPath);
    const prepared = await prepareWAMessageMedia(
      { audio, mimetype: 'audio/ogg; codecs=opus', ptt: true },
      { upload: Kango.waUploadToServer }
    );
    return prepared.audioMessage;
  } finally {
    await fs.promises.rm(outputPath, { force: true }).catch(() => {});
  }
}

function savedKey(m) {
  return `${m.chat}:${m.sender || 'unknown'}`;
}

function pruneSavedAudio() {
  const now = Date.now();
  for (const [key, item] of savedAudio) {
    if (item.expiresAt <= now) savedAudio.delete(key);
  }
}

async function sendAudioSticker(Kango, chat, stickerMessage, audioMessage) {
  const messageId = crypto.randomBytes(11).toString('hex');
  const payload = {
    messageContextInfo: { messageSecret: crypto.randomBytes(32) },
    audioStickerMessage: {
      message: {
        stickerMessage: {
          ...stickerMessage,
          audioMessage,
        },
      },
    },
  };
  return Kango.relayMessage(chat, payload, { messageId });
}

module.exports = [{
  command: ['asticker'],
  desc: 'Create an audio sticker or attach saved audio to a sticker',
  category: 'tools',
  operate: async ({ Kango, m, reply }) => {
    const quoted = m.quoted;
    if (!quoted) {
      return reply(
        '🎵 *AUDIO STICKER*\n\n' +
        '• Reply to a video to create an animated audio sticker (up to 15 seconds).\n' +
        '• Reply to a voice note or song to save its audio.\n' +
        '• Then reply to a sticker with .asticker to attach the saved audio.\n\n' +
        'Saved audio expires after 10 minutes.'
      );
    }

    patchAudioStickerProto();
    pruneSavedAudio();

    const key = savedKey(m);
    const type = quoted.mtype || '';
    const workDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'kango-asticker-'));
    let inputPath;

    try {
      if (type === 'stickerMessage') {
        const saved = savedAudio.get(key);
        if (!saved || saved.expiresAt <= Date.now()) {
          savedAudio.delete(key);
          return reply('❌ No saved audio found. Reply to a voice note or song with .asticker first.');
        }

        const { contextInfo, ...stickerMessage } = quoted;
        await sendAudioSticker(Kango, m.chat, stickerMessage, saved.audioMessage);
        savedAudio.delete(key);
        return;
      }

      if (type !== 'videoMessage' && type !== 'audioMessage') {
        return reply('Reply to a video, voice note, song, or sticker with .asticker.');
      }

      inputPath = await Kango.downloadAndSaveMediaMessage(quoted, 'asticker-media');

      if (type === 'audioMessage') {
        let audioMessage;
        if (quoted.ptt || quoted.mimetype === 'audio/ogg; codecs=opus') {
          const { contextInfo, ...cleanAudio } = quoted;
          audioMessage = cleanAudio;
        } else {
          audioMessage = await uploadAudio(Kango, inputPath);
        }

        savedAudio.set(key, {
          audioMessage,
          expiresAt: Date.now() + SAVED_AUDIO_TTL,
        });
        return reply('✅ Audio saved! Now reply to any sticker with .asticker. It will expire in 10 minutes.');
      }

      const metadata = await probeMedia(inputPath);
      const videoStream = metadata.streams.find(stream => stream.codec_type === 'video');
      const audioStream = metadata.streams.find(stream => stream.codec_type === 'audio');
      if (!videoStream) return reply('❌ I could not find a video track in that file.');
      if (!audioStream) return reply('❌ That video has no audio track.');

      const duration = Number(metadata.format?.duration || videoStream.duration || 0);
      if (duration > MAX_VIDEO_SECONDS + 0.25) {
        return reply('⏱️ Video must be 15 seconds or shorter for an audio sticker.');
      }

      const audioMessage = await uploadAudio(Kango, inputPath, MAX_VIDEO_SECONDS);
      const videoBuffer = await fs.promises.readFile(inputPath);
      const webp = await videoToWebp(videoBuffer);
      const preparedSticker = await prepareWAMessageMedia(
        { sticker: webp, isAnimated: true },
        { upload: Kango.waUploadToServer }
      );

      await sendAudioSticker(Kango, m.chat, preparedSticker.stickerMessage, audioMessage);
    } catch (error) {
      console.error('[asticker] Failed:', error);
      return reply(`❌ Audio sticker failed: ${error.message || 'Unknown error'}`);
    } finally {
      if (inputPath) await fs.promises.rm(inputPath, { force: true }).catch(() => {});
      await fs.promises.rm(workDir, { recursive: true, force: true }).catch(() => {});
    }
  }
}];
