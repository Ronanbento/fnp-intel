/**
 * ═══════════════════════════════════════════════════════════
 * Firebase Admin — Server-side initialization for Next.js
 * ═══════════════════════════════════════════════════════════
 * 
 * Uses service account from GOOGLE_APPLICATION_CREDENTIALS
 * or FIREBASE_SERVICE_ACCOUNT env var (JSON string).
 * Targets 'fnp-db' named database.
 */

import * as admin from 'firebase-admin';
import * as path from 'path';

let _db: admin.firestore.Firestore | null = null;

export function initAdmin(): admin.firestore.Firestore {
    if (_db) return _db;

    if (!admin.apps.length) {
        // Strategy 1: FIREBASE_SERVICE_ACCOUNT as JSON string (Vercel)
        const saJson = process.env.FIREBASE_SERVICE_ACCOUNT;
        if (saJson) {
            try {
                const config = JSON.parse(saJson);
                admin.initializeApp({
                    credential: admin.credential.cert(config)
                });
            } catch (e) {
                console.error('❌ Failed to parse FIREBASE_SERVICE_ACCOUNT:', e);
                throw e;
            }
        }
        // Strategy 2: GOOGLE_APPLICATION_CREDENTIALS file path (local dev)
        else if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
            let credPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
            const fs = require('fs');
            console.log('🔑 [AUTH] Path from env:', credPath);

            // Try a few common resolution strategies
            let fullPath = path.isAbsolute(credPath)
                ? credPath
                : path.resolve(process.cwd(), credPath);

            // Fallback: if not found, try relative to the root if we are in web/
            if (!fs.existsSync(fullPath) && !path.isAbsolute(credPath)) {
                const fallbackPath = path.resolve(process.cwd(), '..', credPath);
                if (fs.existsSync(fallbackPath)) {
                    fullPath = fallbackPath;
                }
            }

            console.log('📍 [AUTH] Resolved path:', fullPath);

            try {
                if (!fs.existsSync(fullPath)) {
                    throw new Error(`Service account file not found at ${fullPath}`);
                }
                const sa = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
                admin.initializeApp({
                    credential: admin.credential.cert(sa)
                });
                console.log('✅ [AUTH] Firebase Admin initialized using cert for project:', sa.project_id);
            } catch (e: any) {
                console.error('❌ [AUTH] CRITICAL ERROR loading service account:', e.message);
                throw new Error(`Failed to initialize Firebase Admin: ${e.message}`);
            }
        }
        // Strategy 3: ADC fallback (GCP environment)
        else {
            console.log('☁️ [AUTH] No local credentials found, using Default Application Credentials (GCP)');
            admin.initializeApp();
        }
    }

    // Use named database 'fnp-db'
    try {
        const { getFirestore } = require('firebase-admin/firestore');
        _db = getFirestore(admin.app(), 'fnp-db');
    } catch {
        // Fallback to default
        _db = admin.firestore();
        console.warn('⚠️ Using default database (fnp-db not available)');
    }

    return _db!;
}

/**
 * Gets an OAuth2 access token for Vertex AI / Firestore REST calls
 */
export async function getAccessToken(): Promise<string> {
    initAdmin(); // Ensure initialized
    const app = admin.app();
    const token = await app.options.credential!.getAccessToken();
    return token.access_token;
}
