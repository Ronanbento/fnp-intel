
import { getToken } from '../utils/firestoreRest';
import * as https from 'https';

const PROJECT_ID = "fnp-intel-monitor";
const LOCATION = "us-central1";
const EMBEDDING_MODEL_ID = "text-multilingual-embedding-002";
const GENERATIVE_MODEL_ID = "gemini-2.0-flash";

/**
 * Generates embeddings using Vertex AI
 */
export async function generateEmbedding(text: string): Promise<number[]> {
    const token = await getToken();

    return new Promise((resolve, reject) => {
        const body = JSON.stringify({
            instances: [{ content: text.replace(/\n/g, " ") }]
        });

        const options: https.RequestOptions = {
            hostname: `${LOCATION}-aiplatform.googleapis.com`,
            port: 443,
            path: `/v1/projects/${PROJECT_ID}/locations/${LOCATION}/publishers/google/models/${EMBEDDING_MODEL_ID}:predict`,
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json; charset=utf-8'
            }
        };

        const req = https.request(options, (res) => {
            let data = '';
            res.on('data', c => data += c);
            res.on('end', () => {
                if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
                    try {
                        const response = JSON.parse(data);
                        if (response.predictions && response.predictions.length > 0) {
                            resolve(response.predictions[0].embeddings.values);
                        } else {
                            reject(new Error("Vertex AI: No predictions returned"));
                        }
                    } catch (e) { reject(e); }
                } else {
                    reject(new Error(`Vertex AI Error ${res.statusCode}: ${data}`));
                }
            });
        });

        req.on('error', (e) => reject(e));
        req.write(body);
        req.end();
    });
}

/**
 * Generates text using Vertex AI (Gemini)
 */
export async function generateContent(systemPrompt: string, userPrompt: string): Promise<string> {
    const token = await getToken();

    return new Promise((resolve, reject) => {
        const body = JSON.stringify({
            contents: [
                { role: "user", parts: [{ text: userPrompt }] }
            ],
            systemInstruction: {
                parts: [{ text: systemPrompt }]
            },
            generationConfig: {
                temperature: 0.2,
                maxOutputTokens: 4096,
                topP: 0.8,
                topK: 40
            }
        });

        const options: https.RequestOptions = {
            hostname: `${LOCATION}-aiplatform.googleapis.com`,
            port: 443,
            path: `/v1/projects/${PROJECT_ID}/locations/${LOCATION}/publishers/google/models/${GENERATIVE_MODEL_ID}:generateContent`,
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json; charset=utf-8'
            }
        };

        const req = https.request(options, (res) => {
            let data = '';
            res.on('data', c => data += c);
            res.on('end', () => {
                if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
                    try {
                        const response = JSON.parse(data);
                        let fullText = "";

                        if (Array.isArray(response)) {
                            response.forEach(part => {
                                if (part.candidates?.[0]?.content?.parts) {
                                    fullText += part.candidates[0].content.parts[0].text;
                                }
                            });
                        } else if (response.candidates?.[0]?.content) {
                            fullText = response.candidates[0].content.parts[0].text;
                        }

                        resolve(fullText);
                    } catch (e) { reject(e); }
                } else {
                    reject(new Error(`Vertex AI Gen Error ${res.statusCode}: ${data}`));
                }
            });
        });

        req.on('error', (e) => reject(e));
        req.write(body);
        req.end();
    });
}
