
import { getAccessToken } from '../firebase-admin';
import * as https from 'https';

const PROJECT_ID = "fnp-intel-monitor";
const DATABASE_ID = "default";

/**
 * Gets authentication token using Firebase Admin SDK
 */
export async function getToken(): Promise<string> {
    return getAccessToken();
}


interface FirestoreRestOptions {
    collection?: string;
    method?: string;
    path?: string;
    body?: any;
    token?: string;
}

/**
 * Helper to make HTTP requests to Firestore REST API
 */
export async function requestFirestore(options: FirestoreRestOptions): Promise<any> {
    const token = options.token || await getToken();
    const method = options.method || 'GET';
    const body = options.body ? JSON.stringify(options.body) : null;

    let apiPath = options.path;

    // Construct default path if not provided
    if (!apiPath && options.collection) {
        // Simple list/query
        apiPath = `projects/${PROJECT_ID}/databases/${DATABASE_ID}/documents/${options.collection}`;
    }

    if (!apiPath) throw new Error("Firestore REST: Path or Collection required");

    // Remove leading slash if any
    if (apiPath.startsWith('/')) apiPath = apiPath.substring(1);

    return new Promise((resolve, reject) => {
        const headers: any = {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        };

        if (body) {
            headers['Content-Length'] = Buffer.byteLength(body);
        }

        const reqOptions: https.RequestOptions = {
            hostname: 'firestore.googleapis.com',
            port: 443,
            path: `/v1/${apiPath}`,
            method: method,
            headers: headers
        };

        const req = https.request(reqOptions, (res) => {
            let data = '';
            res.on('data', c => data += c);
            res.on('end', () => {
                if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
                    try {
                        resolve(JSON.parse(data));
                    } catch (e) {
                        resolve({}); // Empty response
                    }
                } else {
                    reject(new Error(`Firestore REST Error ${res.statusCode}: ${data}`));
                }
            });
        });

        req.on('error', (e) => reject(e));
        if (body) req.write(body);
        req.end();
    });
}

/**
 * Executes a structured query (support for Vector Search)
 */
export async function runQuery(collection: string, query: any): Promise<any[]> {
    const parent = `projects/${PROJECT_ID}/databases/${DATABASE_ID}/documents`;
    const response = await requestFirestore({
        method: 'POST',
        path: `${parent}:runQuery`,
        body: {
            structuredQuery: {
                from: [{ collectionId: collection }],
                ...query
            }
        }
    });

    // Parse response format: [{ document: {...}, readTime: ... }]
    const results: any[] = [];
    if (Array.isArray(response)) {
        response.forEach((item: any) => {
            if (item.document) {
                results.push(parseDocument(item.document));
            }
        });
    }
    return results;
}

/**
 * Lists documents in a collection (supports pagination)
 */
export async function listDocuments(collection: string, pageSize: number = 100, pageToken?: string): Promise<{ documents: any[], nextPageToken?: string }> {
    const parent = `projects/${PROJECT_ID}/databases/${DATABASE_ID}/documents/${collection}`;
    const queryParams = new URLSearchParams({ pageSize: pageSize.toString() });
    if (pageToken) queryParams.append('pageToken', pageToken);

    const response = await requestFirestore({
        method: 'GET',
        path: `${parent}?${queryParams.toString()}`
    });

    const documents = (response.documents || []).map(parseDocument);
    return {
        documents,
        nextPageToken: response.nextPageToken
    };
}

/**
 * Commits a batch of writes
 */
export async function commitBatch(writes: any[]): Promise<any> {
    const parent = `projects/${PROJECT_ID}/databases/${DATABASE_ID}/documents`;
    return requestFirestore({
        method: 'POST',
        path: `${parent}:commit`,
        body: { writes }
    });
}

/**
 * Parses raw Firestore REST Document to JS Object
 */
function parseDocument(doc: any): any {
    const fields = doc.fields || {};
    const obj: any = { _id: doc.name.split('/').pop() };

    for (const [key, val] of Object.entries(fields)) {
        obj[key] = parseValue(val);
    }
    return obj;
}

function parseValue(val: any): any {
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
