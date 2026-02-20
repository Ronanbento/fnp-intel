
const { Firestore } = require('@google-cloud/firestore');
const path = require('path');

const KEY_FILE = path.resolve(__dirname, '../../../fnp-intel-monitor-firebase-adminsdk-fbsvc-8e7c854d21.json');
const DATABASE_ID = 'fnp-db';

console.log('Key File:', KEY_FILE);
console.log('Target DB:', DATABASE_ID);

const db = new Firestore({
    projectId: 'fnp-intel-monitor',
    databaseId: DATABASE_ID,
    keyFilename: KEY_FILE
});

async function main() {
    console.log(`Connecting to ${DATABASE_ID} using direct Firestore client...`);
    try {
        const cols = await db.listCollections();
        console.log('✅ Conexão BEM SUCEDIDA!');
        console.log('Coleções encontradas:', cols.map((c: any) => c.id));

        console.log('Tentando escrever documento de teste...');
        await db.collection('test_connection').doc('ping').set({
            t: new Date(),
            db: DATABASE_ID,
            client: 'google-cloud-firestore'
        });
        console.log('✅ Escrita OK!');
    } catch (e: any) {
        console.error('❌ Falha na conexão:', e.code, e.message);
        console.error('Details:', e);
    }
}

main();
