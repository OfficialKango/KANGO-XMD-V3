const axios = require('axios');
const FormData = require('form-data');

// API Configuration
const FIREBASE_API_KEY = "AIzaSyB3-71wG0fIt0shj0ee4fvx1shcjJHGrrQ";
const PACKAGE_NAME = "ai.generated.art.maker.image.picture.photo.generator.painting";
const SHA1_CERT = "ADC09FCA89A2CE4D0D139031A2A587FA87EE4155";

const BASE_URL = "https://img-gen-prod.ai-arta.com/api/v1";

// Token storage
let AUTH_TOKEN = null;
let REFRESH_TOKEN = null;
let TOKEN_EXPIRY = 0;

// Available styles
const AI_STYLES = ["Photographic", "Fantasy Art", "Cinematic Art", "Anime", "Watercolor", "Graffiti", "Cyberpunk", "Realistic"];

class AIArtGenerator {
    constructor() {
        this.baseUrl = BASE_URL;
    }

    // Firebase Authentication
    async getAndroidHeaders() {
        return {
            'User-Agent': 'Dalvik/2.1.0 (Linux; U; Android 13)',
            'X-Android-Package': PACKAGE_NAME,
            'X-Android-Cert': SHA1_CERT,
            'Content-Type': 'application/json'
        };
    }

    async createAnonymousAccount() {
        try {
            const url = `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${FIREBASE_API_KEY}`;
            const payload = { returnSecureToken: true };
            const headers = await this.getAndroidHeaders();

            console.log('[*] Creating Firebase account...');
            const response = await axios.post(url, payload, { headers, timeout: 10000 });

            if (response.status === 200) {
                const data = response.data;
                AUTH_TOKEN = data.idToken;
                REFRESH_TOKEN = data.refreshToken;
                TOKEN_EXPIRY = Date.now() + (parseInt(data.expiresIn) * 1000);

                console.log('[+] Account created successfully');
                return AUTH_TOKEN;
            }
        } catch (error) {
            console.error('[-] Firebase auth failed:', error.message);
        }
        return null;
    }

    async getValidToken() {
        if (AUTH_TOKEN && Date.now() < TOKEN_EXPIRY) {
            return AUTH_TOKEN;
        }
        return await this.createAnonymousAccount();
    }

    async getAuthHeaders() {
        const token = await this.getValidToken();
        if (!token) throw new Error('Authentication failed');

        return {
            "User-Agent": "AiArt/3.26.9 okHttp/4.12.0 Android",
            "Authorization": token,
            "Accept-Encoding": "gzip"
        };
    }

    // AI Image Generation
    async generateImage(prompt, style = "Photographic") {
        try {
            const headers = await this.getAuthHeaders();
            
            const formData = new FormData();
            formData.append('prompt', prompt);
            formData.append('style', style);
            formData.append('images_num', '1');
            formData.append('aspect_ratio', '1:1');
            formData.append('cfg_scale', '7');
            formData.append('steps', '20');

            console.log(`[*] Generating image: ${prompt}`);
            
            const response = await axios.post(`${this.baseUrl}/text2image`, formData, {
                headers: {
                    ...headers,
                    ...formData.getHeaders()
                },
                timeout: 60000
            });

            if (response.status === 200) {
                const data = response.data;
                const recordId = data.record_id;
                
                if (recordId) {
                    // Poll for result
                    return await this.pollGenerationResult(recordId);
                }
            }
            
            throw new Error('No record ID in response');
        } catch (error) {
            throw new Error(`Generation failed: ${error.message}`);
        }
    }

    async pollGenerationResult(recordId, maxAttempts = 30) {
        const headers = await this.getAuthHeaders();
        
        for (let i = 0; i < maxAttempts; i++) {
            try {
                await new Promise(resolve => setTimeout(resolve, 3000)); // Wait 3 seconds
                
                const response = await axios.get(`${this.baseUrl}/text2image/${recordId}/status`, {
                    headers,
                    timeout: 30000
                });

                if (response.status === 200) {
                    const data = response.data;
                    
                    if (data.status === 'DONE' && data.response && data.response.length > 0) {
                        const imageUrl = data.response[0].url;
                        if (imageUrl) {
                            console.log('[+] Image generated successfully:', imageUrl);
                            return {
                                success: true,
                                images: [imageUrl],
                                message: "Image generated successfully!"
                            };
                        }
                    } else if (data.status === 'FAILED') {
                        throw new Error('Generation failed on server');
                    }
                }
            } catch (error) {
                console.log(`Poll attempt ${i + 1} failed:`, error.message);
            }
        }
        
        throw new Error('Generation timeout after multiple attempts');
    }

    async getAvailableStyles() {
        return AI_STYLES;
    }
}

module.exports = new AIArtGenerator();