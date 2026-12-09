const axios = require('axios');

// Suno API configuration
const SUNO_API_BASE = "https://api.songgenerator.org";

class SunoGenerator {
    constructor() {
        this.baseUrl = SUNO_API_BASE;
    }

    // Helper function to generate device ID
    generateDeviceId() {
        return Array.from({length: 16}, () => 
            Math.floor(Math.random() * 16).toString(16)
        ).join('');
    }

    // Helper function to clean filename
    cleanFilename(name) {
        return name.replace(/[<>:"/\\|?*]/g, '').substring(0, 50);
    }

    // Helper function to get default thumbnail
    async getDefaultThumbnail() {
        try {
            const response = await axios.get('https://i.imgur.com/6H0FXSa.jpeg', { 
                responseType: 'arraybuffer',
                timeout: 10000
            });
            return Buffer.from(response.data);
        } catch {
            // Return null if thumbnail fails
            return null;
        }
    }

    // Main song generation function
    async generateSong(prompt, options = {}) {
        try {
            const deviceId = this.generateDeviceId();
            let token;
            
            // Step 1: Sign in to get token
            try {
                const signinResponse = await axios.post(`${this.baseUrl}/signin`, {
                    platform: 'android',
                    device_id: deviceId
                }, {
                    timeout: 30000
                });

                token = signinResponse.data?.data?.token || signinResponse.data?.token;
                if (!token) {
                    throw new Error('No authentication token received');
                }
            } catch (authError) {
                console.error('Auth error:', authError);
                throw new Error('Authentication failed: Unable to connect to music service');
            }

            // Step 2: Generate song
            const songData = {
                name: prompt.substring(0, 30) + (prompt.length > 30 ? '...' : ''),
                prompt: prompt,
                genre: options.genre || 'pop',
                mood: options.mood || 'happy',
                vocal_gender: options.vocal_gender || 'female',
                make_instrumental: options.make_instrumental || false,
                is_lyric: options.is_lyric || false
            };

            let requestId;
            try {
                const generateResponse = await axios.post(`${this.baseUrl}/users/make-song`, songData, {
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    },
                    timeout: 30000
                });

                requestId = generateResponse.data?.request_id || generateResponse.data?.id || 
                           (generateResponse.data?.data && generateResponse.data.data.request_id);
                
                if (!requestId) {
                    throw new Error('No request ID received');
                }
            } catch (generateError) {
                console.error('Generate error:', generateError);
                throw new Error('Failed to start song creation process');
            }

            // Step 3: Poll for status
            let attempts = 0;
            const maxAttempts = 72; // 6 minutes max (72 * 5s = 360s)
            
            const pollStatus = async () => {
                while (attempts < maxAttempts) {
                    attempts++;
                    await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5 seconds
                    
                    try {
                        const statusResponse = await axios.get(`${this.baseUrl}/users/request-status/${requestId}`, {
                            headers: {
                                'Authorization': `Bearer ${token}`
                            },
                            timeout: 30000
                        });

                        const data = statusResponse.data?.data || statusResponse.data;
                        const status = data?.request_status || data?.status;

                        if (status === 'COMPLETED') {
                            // Extract audio URL
                            const resultData = data.result_data;
                            let audioUrl = null;
                            
                            if (typeof resultData === 'string' && resultData.startsWith('http')) {
                                audioUrl = resultData;
                            } else if (Array.isArray(resultData) && resultData.length > 0) {
                                audioUrl = resultData[0].audio_url || resultData[0];
                            }

                            const songTitle = data.title || songData.name;

                            if (audioUrl) {
                                return {
                                    success: true,
                                    audioUrl: audioUrl,
                                    songTitle: songTitle,
                                    prompt: prompt,
                                    generationTime: Math.ceil(attempts * 5 / 60),
                                    message: "Song generated successfully!"
                                };
                            } else {
                                throw new Error('No audio URL found in response');
                            }

                        } else if (status === 'FAILED' || status === 'ERROR') {
                            const errorMsg = data?.error || data?.message || 'Unknown error occurred';
                            throw new Error(`Generation failed: ${errorMsg}`);
                        }
                    } catch (pollError) {
                        if (attempts >= maxAttempts) {
                            throw new Error('Song generation timeout. The servers might be busy.');
                        }
                        // Continue polling on other errors
                        console.log(`Poll attempt ${attempts} failed:`, pollError.message);
                    }
                }
                
                throw new Error('Song generation timeout after maximum attempts');
            };

            return await pollStatus();

        } catch (error) {
            console.error('Error in suno generation:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    // Get available genres
    getAvailableGenres() {
        return ['pop', 'rock', 'hiphop', 'jazz', 'classical', 'electronic', 'rnb', 'country', 'lofi'];
    }

    // Get available moods
    getAvailableMoods() {
        return ['happy', 'sad', 'energetic', 'calm', 'romantic', 'epic', 'chill', 'dreamy'];
    }

    // Get available vocal genders
    getAvailableVocalGenders() {
        return ['male', 'female', 'both', 'none'];
    }
}

module.exports = new SunoGenerator();