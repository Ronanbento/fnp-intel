/**
 * ═══════════════════════════════════════════════════════════
 * Vertex AI Service — Unified (Server-side only)
 * ═══════════════════════════════════════════════════════════
 * 
 * Single source of truth for all Vertex AI interactions.
 * Uses gemini-2.0-flash for generation, text-multilingual-embedding-002 for embeddings.
 */

import { getAccessToken } from '../firebase-admin';
import * as https from 'https';

const PROJECT_ID = process.env.VERTEX_AI_PROJECT || "fnp-intel-monitor";
const LOCATION = process.env.VERTEX_AI_LOCATION || "us-central1";
const EMBEDDING_MODEL_ID = "text-multilingual-embedding-002"; // 768 dimensions
const GENERATIVE_MODEL_ID = "gemini-2.0-flash";

/**
 * Generates embeddings using Vertex AI
 */
export async function generateEmbedding(text: string): Promise<number[]> {
    const token = await getAccessToken();

    return new Promise((resolve, reject) => {
        const body = JSON.stringify({
            instances: [{ content: text.replace(/\n/g, " ").substring(0, 3000) }]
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
                    reject(new Error(`Vertex AI Embedding Error ${res.statusCode}: ${data.substring(0, 500)}`));
                }
            });
        });

        req.on('error', (e) => reject(e));
        req.write(body);
        req.end();
    });
}

/**
 * Generates text using Vertex AI (Gemini 2.0 Flash)
 * Supports both single-prompt and system+user prompt patterns.
 */
export async function generateContent(systemPrompt: string, userPrompt?: string): Promise<string> {
    const token = await getAccessToken();

    const contents: any[] = [];
    const bodyObj: any = {
        generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 4096,
            topP: 0.8,
            topK: 40
        }
    };

    if (userPrompt) {
        // System + User prompt pattern (RAG)
        bodyObj.systemInstruction = { parts: [{ text: systemPrompt }] };
        contents.push({ role: "user", parts: [{ text: userPrompt }] });
    } else {
        // Single prompt pattern (legacy compatibility)
        contents.push({ role: "user", parts: [{ text: systemPrompt }] });
    }
    bodyObj.contents = contents;

    return new Promise((resolve, reject) => {
        const body = JSON.stringify(bodyObj);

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
                            fullText = response.candidates[0].content.parts
                                .map((p: any) => p.text || '')
                                .join('');
                        }

                        if (!fullText) {
                            console.warn("⚠️ Vertex AI returned empty response:", JSON.stringify(response).substring(0, 300));
                        }

                        resolve(fullText);
                    } catch (e) { reject(e); }
                } else {
                    reject(new Error(`Vertex AI Gen Error ${res.statusCode}: ${data.substring(0, 500)}`));
                }
            });
        });

        req.on('error', (e) => reject(e));
        req.write(body);
        req.end();
    });
}
