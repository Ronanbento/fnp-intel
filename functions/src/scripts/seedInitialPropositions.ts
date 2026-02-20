/**
 * ═══════════════════════════════════════════════════════════
 * Seed Inicial - PL 5473/2025
 * ═══════════════════════════════════════════════════════════
 * 
 * Insere uma proposição inicial para que o Sync tenha o que processar.
 */

const { Firestore } = require('@google-cloud/firestore');
import * as path from 'path';

const KEY_FILE = path.resolve(__dirname, '../../../fnp-intel-monitor-firebase-adminsdk-fbsvc-8e7c854d21.json');
const DATABASE_ID = 'fnp-db';

const db = new Firestore({
    projectId: 'fnp-intel-monitor',
    databaseId: DATABASE_ID,
    keyFilename: KEY_FILE
});

async function main() {
    console.log('🌱 Inserindo PL 5473/2025 de teste...');
    try {
        await db.collection('propositions').doc('CAMARA-2478546').set({
            id: 'CAMARA-2478546',
            house: 'CAMARA',
            type: 'PL',
            number: 5473,
            year: 2025,
            displayName: 'PL 5473/2025',
            createdAt: new Date(),
            updatedAt: new Date(),
            priority: 'Alta', // Forçar aparecer na home
            theme: 'Economia'
        });
        console.log('✅ PL 5473/2025 inserido.');
    } catch (e) {
        console.error('❌ Erro:', e);
    }
}

main();
