const axios = require('axios');
const { fetchSaveTubeMedia } = require('./savetube');
const { fetchSnapYTMedia } = require('./snapyt');
// All YouTube downloads now use the official KANGO API backend.
// This shared function also covers song, music, video and document-style commands.
async function fetchYouTubeMedia(videoUrl, mediaType = 'audio') {
  return require('./api-downloaders').fetchYouTubeMedia(videoUrl, mediaType);
}


// Function to fetch MP3 download URL
async function fetchMp3DownloadUrl(link) {
  try {
    // Use the new working API
    const apiUrl = `https://yt-dl.officialhectormanuel.workers.dev/?url=${encodeURIComponent(link)}`;
    const response = await axios.get(apiUrl);
    const data = response.data;

    if (data?.status && data?.audio) {
      return data.audio;
    } else {
      throw new Error('No audio URL in response');
    }
  } catch (error) {
    console.error('Error with new MP3 API:', error.message);
    throw new Error('Failed to fetch MP3 download URL');
  }
}


//=====Video Download Function===//
async function fetchVideoDownloadUrl(link) {
  try {
    // Use the new working API
    const apiUrl = `https://yt-dl.officialhectormanuel.workers.dev/?url=${encodeURIComponent(link)}`;
    const response = await axios.get(apiUrl);
    const data = response.data;

    if (data?.status && data?.videos && Object.keys(data.videos).length > 0) {
      // Get the highest quality video available
      let videoUrl = '';
      let quality = '';
      
      // Try to get the best quality available (360p, 480p, 720p, etc.)
      const qualityOrder = ['360', '240', '144', '480', '720'];
      for (const q of qualityOrder) {
        if (data.videos[q]) {
          videoUrl = data.videos[q];
          quality = q + 'p';
          break;
        }
      }
      
      // If no specific quality found, use the first available video
      if (!videoUrl && data.videos[0]) {
        videoUrl = data.videos[0];
        quality = 'best available';
      }

      if (videoUrl) {
        return {
          download_url: videoUrl,
          title: data.title || 'YouTube Video',
          thumbnail: data.thumbnail,
          quality: quality
        };
      } else {
        throw new Error('No video URL found in response');
      }
    } else {
      throw new Error('No video data in API response');
    }
  } catch (error) {
    console.error('Error with new Video API:', error.message);
    throw new Error('Failed to fetch video download URL: ' + error.message);
  }
}


// Provider API clients used by the download command plugins.
async function fetchFacebookData(url) {
  const { data } = await axios.get('https://api-aswin-sparky.koyeb.app/api/downloader/fbdl', { params: { url } });
  return data;
}

async function fetchInstagramData(url) {
  const { data } = await axios.get('https://api.nexoracle.com/downloader/insta', { params: { apikey: 'MatrixZatKing', url } });
  return data;
}

async function fetchSpotifyData(url) {
  return axios.get('https://api.nexoracle.com/downloader/spotify', { params: { apikey: 'MatrixZatKing', url } });
}

async function fetchMusicSearchData(query) {
  return axios.get('https://apis.davidcyriltech.my.id/play', { params: { query } });
}

async function fetchYoutubeSongAudio(url) {
  return axios.get('https://api.nexoracle.com/downloader/yt-audio2', { params: { apikey: 'MatrixZatKing', url } });
}


// Additional downloader and media-provider API clients.
async function fetchApkSearch(query) {
  const { data } = await axios.get('https://bk9.fun/search/apk', { params: { q: query } });
  return data;
}
async function fetchApkDetails(id) {
  const { data } = await axios.get('https://bk9.fun/download/apk', { params: { id } });
  return data;
}
async function fetchGoogleDriveData(url) {
  return axios.get('https://api.siputzx.my.id/api/d/gdrive', { params: { url } });
}
async function fetchPinterestData(query) {
  return axios.get('https://api.siputzx.my.id/api/s/pinterest', { params: { query } });
}
function fetchImageGenerationUrl(prompt) {
  return `https://img.hazex.workers.dev/?prompt=${encodeURIComponent(prompt)}`;
}
async function fetchItunesData(query) {
  return axios.get('https://api.popcat.xyz/itunes', { params: { q: query } });
}
async function fetchMediafireData(url) {
  return axios.get('https://api.siputzx.my.id/api/d/mediafire', { params: { url } });
}
async function fetchXnxxSearch(query) {
  const { data } = await axios.get('https://api-aswin-sparky.koyeb.app/api/search/xnxx', { params: { search: query } });
  return data;
}
async function fetchXnxxVideo(url) {
  const { data } = await axios.get('https://api-aswin-sparky.koyeb.app/api/downloader/xnxx', { params: { url } });
  return data;
}
async function fetchRingtoneData(query) {
  const { ringtone } = require('./scraper');
  return ringtone.ringtone(query);
}

module.exports = {
  fetchSaveTubeMedia,
  fetchSnapYTMedia,
  fetchYouTubeMedia,
  fetchMp3DownloadUrl,
  fetchVideoDownloadUrl,
  fetchFacebookData,
  fetchInstagramData,
  fetchSpotifyData,
  fetchMusicSearchData,
  fetchYoutubeSongAudio,
  fetchApkSearch,
  fetchApkDetails,
  fetchGoogleDriveData,
  fetchPinterestData,
  fetchImageGenerationUrl,
  fetchItunesData,
  fetchMediafireData,
  fetchXnxxSearch,
  fetchXnxxVideo,
  fetchRingtoneData,
};
