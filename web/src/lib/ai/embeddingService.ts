/**
 * ═══════════════════════════════════════════════════════════
 * Embedding Service — Wrapper + Batch Processing
 * ═══════════════════════════════════════════════════════════
 * 
 * Re-exports generateEmbedding from vertexService for consistency.
 * Contains embedMissingChunks for batch processing knowledge_base.
 */

import { generateEmbedding as generateVertexEmbedding } from './vertexService';
import { getAccessToken } from '../firebase-admin';
import * as https from 'https';

const PROJECT_ID = process.env.VERTEX_AI_PROJECT || "fnp-intel-monitor";
const DATABASE_ID = "default";

/**
 * Re-export for consistent API
 */
export async function generateEmbedding(text: string): Promise<number[]> {
    return generateVertexEmbedding(text);
}

/**
 * List documents from Firestore REST API (paginated)
 */
async function listDocsRest(collection: string, pageSize: number, pageToken?: string): Promise<{ documents: any[], nextPageToken?: string }> {
    const token = await getAccessToken();
    let path = `/v1/projects/${PROJECT_ID}/databases/${DATABASE_ID}/documents/${collection}?pageSize=${pageSize}`;
    if (pageToken) path += `&pageToken=${encodeURIComponent(pageToken)}`;

    return new Promise((resolve, reject) => {
        const req = https.request({
            hostname: 'firestore.googleapis.com',
            port: 443,
            path,
            method: 'GET',
            headers: { 'Authorization': `Bearer ${token}` }
        }, (res) => {
            let data = '';
            res.on('data', c => data += c);
            res.on('end', () => {
                if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
                    try {
                        const parsed = JSON.parse(data);
                        const docs = (parsed.documents || []).map(parseDocument);
                        resolve({ documents: docs, nextPageToken: parsed.nextPageToken });
                    } catch (e) { resolve({ documents: [] }); }
                } else {
                    reject(new Error(`REST List Error ${res.statusCode}: ${data.substring(0, 300)}`));
                }
            });
        });
        req.on('error', reject);
        req.end();
    });
}

/**
 * Commit batch writes via REST
 */
async function commitBatchRest(writes: any[]): Promise<void> {
    const token = await getAccessToken();
    const body = JSON.stringify({ writes });

    return new Promise((resolve, reject) => {
        const req = https.request({
            hostname: 'firestore.googleapis.com',
            port: 443,
            path: `/v1/projects/${PROJECT_ID}/databases/${DATABASE_ID}/documents:commit`,
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(body)
            }
        }, (res) => {
            let data = '';
            res.on('data', c => data += c);
            res.on('end', () => {
                if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
                    resolve();
                } else {
                    reject(new Error(`REST Commit Error ${res.statusCode}: ${data.substring(0, 300)}`));
                }
            });
        });
        req.on('error', reject);
        req.write(body);
        req.end();
    });
}

function parseDocument(doc: any): any {
    const fields = doc.fields || {};
    const obj: any = { _id: doc.name.split('/').pop(), _name: doc.name };
    for (const [key, val] of Object.entries(fields)) {
        obj[key] = parseValue(val);
    }
    return obj;
}

function parseValue(val: any): any {
    if (!val) return null;
    if (val.stringValue !== undefined) return val.stringValue;
    if (val.integerValue !== undefined) return parseInt(val.integerValue);
    if (val.doubleValue !== undefined) return parseFloat(val.doubleValue);
    if (val.booleanValue !== undefined) return val.booleanValue;
    if (val.timestampValue !== undefined) return val.timestampValue;
    if (val.arrayValue !== undefined) return (val.arrayValue.values || []).map(parseValue);
    if (val.mapValue !== undefined) {
        const map: any = {};
        for (const [k, v] of Object.entries((val.mapValue.fields || {}) as any)) {
            map[k] = parseValue(v);
        }
        return map;
    }
    return null;
}

/**
 * Process chunks in knowledge_base that lack embeddings
 */
export async function embedMissingChunks(limit: number = 500, dryRun: boolean = false): Promise<number> {
    console.log(`📡 Starting embedding scan (limit: ${limit}, dryRun: ${dryRun})...`);

    let pageToken: string | undefined = undefined;
    let totalProcessed = 0;
    let totalScanned = 0;
    const PAGE_SIZE = 300;

    try {
        do {
            const { documents, nextPageToken } = await listDocsRest('knowledge_base', PAGE_SIZE, pageToken);
            pageToken = nextPageToken;

            if (!documents || documents.length === 0) {
                if (!pageToken) break;
                continue;
            }

            totalScanned += documents.length;

            // Filter for missing embeddings
            const pending = documents.filter((d: any) => !d.embedding);

            if (pending.length === 0) {
                process.stdout.write(`   Scanning... ${totalScanned} docs checked (0 pending)\r`);
                continue;
            }

            console.log(`\n   Found ${pending.length} pending in batch (scanned ${totalScanned})`);

            if (dryRun) {
                totalProcessed += pending.length;
                if (totalProcessed >= limit) return totalProcessed;
                continue;
            }

            // Process in micro-batches
            const BATCH_SIZE = 50;
            for (let i = 0; i < pending.length; i += BATCH_SIZE) {
                const slice = pending.slice(i, i + BATCH_SIZE);
                const writes: any[] = [];

                await Promise.all(slice.map(async (doc) => {
                    if (totalProcessed >= limit) return;
                    const text = doc.text;
                    const docName = doc._name;

                    if (text && docName) {
                        try {
                            const vector = await generateEmbedding(text);
                            writes.push({
                                update: {
                                    name: docName,
                                    fields: {
                                        embedding: {
                                            mapValue: {
                                                fields: {
                                                    value: { arrayValue: { values: vector.map(v => ({ doubleValue: v })) } },
                                                    __type__: { stringValue: "__vector__" }
                                                }
                                            }
                                        },
                                        embedding_model: { stringValue: "text-multilingual-embedding-002" },
                                        updatedAt: { timestampValue: new Date().toISOString() }
                                    }
                                },
                                updateMask: { fieldPaths: ['embedding', 'embedding_model', 'updatedAt'] }
                            });
                            totalProcessed++;
                        } catch (e: any) {
                            console.error(`   ❌ Failed: ${doc._id}: ${e.message}`);
                        }
                    }
                }));

                if (writes.length > 0) {
                    await commitBatchRest(writes);
                }

                process.stdout.write(`   ✨ Progress: ${totalProcessed}/${limit} (Scanned: ${totalScanned})\r`);
                if (totalProcessed >= limit) break;
            }

            if (totalProcessed >= limit) break;
        } while (pageToken);

    } catch (e: any) {
        console.error("❌ Embedding scan error:", e.message);
    }

    console.log(`\n✅ Done. Processed: ${totalProcessed} (Scanned: ${totalScanned})`);
    return totalProcessed;
}
