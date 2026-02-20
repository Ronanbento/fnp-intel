/**
 * ═══════════════════════════════════════════════════════════
 * Seed Prefeitos — Popular coleção Firestore
 * ═══════════════════════════════════════════════════════════
 * 
 * Popula coleção de prefeitos da FNP com dados dos principais municípios.
 * Permite associar recomendações personalizadas por região/porte.
 * 
 * Uso: npx ts-node src/scripts/seedPrefeitos.ts
 */

const { Firestore } = require('@google-cloud/firestore');
import * as path from 'path';

// Configuração de Credenciais Explícita
// JSON localizado em API CONGRESSO/fnp-intel-monitor-firebase-adminsdk-fbsvc-8e7c854d21.json
const KEY_FILE = path.resolve(__dirname, '../../../fnp-intel-monitor-firebase-adminsdk-fbsvc-8e7c854d21.json');
const DATABASE_ID = 'fnp-db';

console.log('Key File:', KEY_FILE);
console.log('Target DB:', DATABASE_ID);

const db = new Firestore({
    projectId: 'fnp-intel-monitor',
    databaseId: DATABASE_ID,
    keyFilename: KEY_FILE
});

// Dados reais de prefeitos das capitais e grandes cidades
const PREFEITOS: {
    nome: string;
    municipio: string;
    uf: string;
    partido: string;
    populacao: number;
    regiao: string;
}[] = [
        // SUDESTE
        { nome: 'Ricardo Nunes', municipio: 'São Paulo', uf: 'SP', partido: 'MDB', populacao: 12325232, regiao: 'Sudeste' },
        { nome: 'Eduardo Paes', municipio: 'Rio de Janeiro', uf: 'RJ', partido: 'PSD', populacao: 6748000, regiao: 'Sudeste' },
        { nome: 'Fuad Noman', municipio: 'Belo Horizonte', uf: 'MG', partido: 'PSD', populacao: 2530701, regiao: 'Sudeste' },
        { nome: 'Lorenzo Pazolini', municipio: 'Vitória', uf: 'ES', partido: 'REP', populacao: 365855, regiao: 'Sudeste' },
        { nome: 'Gustavo Naves', municipio: 'Campinas', uf: 'SP', partido: 'REP', populacao: 1223237, regiao: 'Sudeste' },
        { nome: 'Tiago Amaral', municipio: 'Londrina', uf: 'PR', partido: 'PSD', populacao: 580870, regiao: 'Sul' },

        // NORDESTE
        { nome: 'Bruno Reis', municipio: 'Salvador', uf: 'BA', partido: 'UNIÃO', populacao: 2886698, regiao: 'Nordeste' },
        { nome: 'João Campos', municipio: 'Recife', uf: 'PE', partido: 'PSB', populacao: 1661017, regiao: 'Nordeste' },
        { nome: 'Evandro Leitão', municipio: 'Fortaleza', uf: 'CE', partido: 'PT', populacao: 2686612, regiao: 'Nordeste' },
        { nome: 'João Henrique', municipio: 'São Luís', uf: 'MA', partido: 'PL', populacao: 1115932, regiao: 'Nordeste' },
        { nome: 'Cícero Lucena', municipio: 'João Pessoa', uf: 'PB', partido: 'PP', populacao: 825796, regiao: 'Nordeste' },

        // SUL
        { nome: 'Sebastião Melo', municipio: 'Porto Alegre', uf: 'RS', partido: 'MDB', populacao: 1492530, regiao: 'Sul' },
        { nome: 'Eduardo Pimentel', municipio: 'Curitiba', uf: 'PR', partido: 'PSD', populacao: 1963726, regiao: 'Sul' },
        { nome: 'Topázio Neto', municipio: 'Florianópolis', uf: 'SC', partido: 'PSD', populacao: 516524, regiao: 'Sul' },

        // CENTRO-OESTE
        { nome: 'Adriana Accorsi', municipio: 'Goiânia', uf: 'GO', partido: 'PT', populacao: 1555626, regiao: 'Centro-Oeste' },
        { nome: 'Abilio Brunini', municipio: 'Cuiabá', uf: 'MT', partido: 'PL', populacao: 650912, regiao: 'Centro-Oeste' },

        // NORTE
        { nome: 'David Almeida', municipio: 'Manaus', uf: 'AM', partido: 'AVANTE', populacao: 2255903, regiao: 'Norte' },
        { nome: 'Edmilson Rodrigues', municipio: 'Belém', uf: 'PA', partido: 'PSOL', populacao: 1506420, regiao: 'Norte' },
    ];

async function main() {
    console.log('═'.repeat(60));
    console.log('🌱 SEED PREFEITOS (Direct Cloud Client)');
    console.log('═'.repeat(60));

    const batch = db.batch();
    let count = 0;

    for (const p of PREFEITOS) {
        const id = `PRF-${p.uf}-${p.municipio.toLowerCase().replace(/\s+/g, '-').normalize('NFD').replace(/[\u0300-\u036f]/g, '')}`;
        const docRef = db.collection('prefeitos').doc(id);

        batch.set(docRef, {
            id,
            ...p,
            createdAt: new Date(), // Using native Date instead of FieldValue.serverTimestamp()
        }, { merge: true });

        count++;
        console.log(`   ✅ ${p.nome} — ${p.municipio}/${p.uf}`);
    }

    try {
        await batch.commit();
        console.log(`\n✅ ${count} prefeitos salvos no Firestore (fnp-db) com sucesso.`);
    } catch (error: any) {
        console.error('\n❌ ERRO AO SALVAR BATCH:', error);
        console.error('Code:', error.code);
        process.exit(1);
    }
    console.log('🏁 Seed concluído.');
}

main().catch(err => {
    console.error('💥 Fatal Stack:', err);
    process.exit(1);
});
