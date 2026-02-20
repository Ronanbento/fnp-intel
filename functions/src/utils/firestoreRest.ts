
import * as admin from 'firebase-admin';
import * as https from 'https';

const PROJECT_ID = "fnp-intel-monitor";
const DATABASE_ID = "default";

/**
 * Gets authentication token using Firebase Admin SDK
 */
export async function getToken(): Promise<string> {
    if (!admin.apps.length) {
        admin.initializeApp({ projectId: PROJECT_ID });
    }
    const tokenObj = await admin.credential.applicationDefault().getAccessToken();
    return tokenObj.access_token;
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

    if (!apiPath && options.collection) {
        apiPath = `projects/${PROJECT_ID}/databases/${DATABASE_ID}/documents/${options.collection}`;
    }

    if (!apiPath) throw new Error("Firestore REST: Path or Collection required");
    if (apiPath.startsWith('/')) apiPath = apiPath.substring(1);

    return new Promise((resolve, reject) => {
        const headers: any = {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        };
        if (body) headers['Content-Length'] = Buffer.byteLength(body);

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
                    try { resolve(JSON.parse(data)); } catch (e) { resolve({}); }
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
