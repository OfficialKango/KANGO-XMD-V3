const { fetchYouTubeMedia } = require('../../../kango/media');
const yts = require('yt-search');

module.exports = [{
  command: ["video"],
  operate: async ({
    Kango,
    m,
    reply,
    text,
  }) => {
    // React when processing starts
    await Kango.sendMessage(m.chat, {
      react: {
        text: "🎬",
        key: m.key
      }
    });

    if (!text) {
      await Kango.sendMessage(m.chat, {
        react: {
          text: "❌",
          key: m.key
        }
      });
      return reply("❌ *What video do you want to download?*");
    }

    try {
      // Determine if input is a YouTube link or search query
      let videoUrl = '';
      let previewTitle = '';
      let previewThumbnail = '';

      if (text.startsWith('http://') || text.startsWith('https://')) {
        videoUrl = text;
      } else {
        // Search YouTube for the video
        const { videos } = await yts(text);
        if (!videos || videos.length === 0) {
          await Kango.sendMessage(m.chat, {
            react: {
              text: "❌",
              key: m.key
            }
          });
          return reply("❌ *No videos found!*");
        }
        videoUrl = videos[0].url;
        previewTitle = videos[0].title;
        previewThumbnail = videos[0].thumbnail;
      }

      // Validate YouTube URL
      let urls = videoUrl.match(/(?:https?:\/\/)?(?:youtu\.be\/|(?:www\.|m\.)?youtube\.com\/(?:watch\?v=|v\/|embed\/|shorts\/|playlist\?list=)?)([a-zA-Z0-9_-]{11})/gi);
      if (!urls) {
        await Kango.sendMessage(m.chat, {
          react: {
            text: "❌",
            key: m.key
          }
        });
        return reply("❌ *This is not a valid YouTube link!*");
      }

      // Use the system function to get video data
      const videoData = await fetchYouTubeMedia(videoUrl, 'video');
      const title = videoData.title || previewTitle || 'video.mp4';
      const videoDownloadBuffer = videoData.buffer;

      // Send preview with thumbnail before downloading
      await Kango.sendMessage(m.chat, {
        image: { url: previewThumbnail || videoData.thumbnail },
        caption: `🎬 *${title}*\n\n𝘿𝙤𝙬𝙣𝙡𝙤𝙖𝙙𝙞𝙣𝙜 𝙮𝙤𝙪𝙧 𝙫𝙞𝙙𝙚𝙤... 📥\n\n> *Powered By Hector*`
      }, { quoted: m });

      // Send the video file
      await Kango.sendMessage(m.chat, {
        video: videoDownloadBuffer,
        mimetype: 'video/mp4',
        fileName: `${title.replace(/[^a-zA-Z0-9-_\.]/g, '_')}.mp4`,
        caption: `🎬 *${title}*\n\n✅ 𝘿𝙤𝙬𝙣𝙡𝙤𝙖𝙙 𝙘𝙤𝙢𝙥𝙡𝙚𝙩𝙚!\n\n> *Powered By Hector*`
      }, { quoted: m });

      // Success reaction
      await Kango.sendMessage(m.chat, {
        react: {
          text: "✅",
          key: m.key
        }
      });

    } catch (error) {
      console.error('Error in video command:', error);
      await Kango.sendMessage(m.chat, {
        react: {
          text: "❌",
          key: m.key
        }
      });
      reply("❌ *Download failed. Please try again later.*");
    }
  }
}];
