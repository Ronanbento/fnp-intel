
import * as admin from 'firebase-admin';
const serviceAccount = require('../../../fnp-intel-monitor-firebase-adminsdk-fbsvc-8e7c854d21.json');

console.log('Project ID from JSON:', serviceAccount.project_id);

// Force compilation with 'as any' to avoid TS error about databaseId
admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    databaseId: '(default)'
} as any);

const db = admin.firestore();

async function main() {
    console.log('Attempting to list collections with databaseId: (default)...');
    try {
        const cols = await db.listCollections();
        console.log('Collections command executed.');
        if (cols.length === 0) {
            console.log('No collections found (but connection OK).');
        } else {
            console.log('Collections found:', cols.map(c => c.id));
        }

        console.log('Attempting to write doc...');
        await db.collection('test_connection').doc('ping').set({
            t: admin.firestore.FieldValue.serverTimestamp()
        });
        console.log('Write Success!');
    } catch (e: any) {
        console.error('Connection Failed:', e.code, e.message);
    }
}

main();
