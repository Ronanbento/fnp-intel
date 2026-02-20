/**
 * ═══════════════════════════════════════════════════════════
 * Seed Parlamentares — Popular coleção Firestore
 * ═══════════════════════════════════════════════════════════
 * 
 * Busca parlamentares da API da Câmara e do Senado.
 * Associa automaticamente parlamentares às proposições onde são autores/relatores.
 * 
 * Uso: npx ts-node src/scripts/seedParlamentares.ts
 */

const { Firestore } = require('@google-cloud/firestore');
import * as path from 'path';
import axios from 'axios';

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

interface ParlamentarSeed {
    id: string;
    nome: string;
    nomeCompleto: string;
    partido: string;
    uf: string;
    casa: 'CAMARA' | 'SENADO';
    foto: string;
    email: string;
    urlPerfil: string;
    proposicoesRelacionadas: string[];
}

async function fetchSenadoresAtuais(): Promise<ParlamentarSeed[]> {
    console.log('📡 Buscando senadores atuais...');
    try {
        const res = await axios.get(
            'https://legis.senado.leg.br/dadosabertos/senador/lista/atual',
            { headers: { Accept: 'application/json' }, timeout: 15000 }
        );

        const parlamentares = res.data?.ListaParlamentarEmExercicio?.Parlamentares?.Parlamentar || [];
        return parlamentares.map((p: any) => {
            const id = p.IdentificacaoParlamentar;
            return {
                id: `SEN-${id.CodigoParlamentar}`,
                nome: id.NomeParlamentar || '',
                nomeCompleto: id.NomeCompletoParlamentar || id.NomeParlamentar || '',
                partido: id.SiglaPartidoParlamentar || '',
                uf: id.UfParlamentar || '',
                casa: 'SENADO' as const,
                foto: id.UrlFotoParlamentar || '',
                email: id.EmailParlamentar || '',
                urlPerfil: id.UrlPaginaParlamentar || `https://www.senado.leg.br/senadores/senador/${id.CodigoParlamentar}`,
                proposicoesRelacionadas: [],
            };
        });
    } catch (err: any) {
        console.error('❌ Senadores:', err.message);
        return [];
    }
}

async function fetchDeputadosAtuais(): Promise<ParlamentarSeed[]> {
    console.log('📡 Buscando deputados atuais...');
    try {
        const res = await axios.get(
            'https://dadosabertos.camara.leg.br/api/v2/deputados?ordem=ASC&ordenarPor=nome&itens=100',
            { headers: { Accept: 'application/json' }, timeout: 15000 }
        );

        const deputados = res.data?.dados || [];
        return deputados.map((d: any) => ({
            id: `DEP-${d.id}`,
            nome: d.nome || '',
            nomeCompleto: d.nome || '',
            partido: d.siglaPartido || '',
            uf: d.siglaUf || '',
            casa: 'CAMARA' as const,
            foto: d.urlFoto || '',
            email: d.email || '',
            urlPerfil: d.uri || `https://www.camara.leg.br/deputados/${d.id}`,
            proposicoesRelacionadas: [],
        }));
    } catch (err: any) {
        console.error('❌ Deputados:', err.message);
        return [];
    }
}

async function associatePropositions(parlamentares: ParlamentarSeed[]): Promise<void> {
    console.log('🔗 Associando proposições...');
    try {
        const propsSnapshot = await db.collection('propositions').get();
        if (propsSnapshot.empty) {
            console.log('   ⚠️ Nenhuma proposição encontrada no banco.');
            return;
        }

        for (const propDoc of propsSnapshot.docs) {
            const prop = propDoc.data();
            const authors = (prop.apiData?.authors || '').toLowerCase();
            const relator = (prop.liveData?.rapporteur || '').toLowerCase();

            for (const p of parlamentares) {
                const nameLower = p.nome.toLowerCase();
                if ((authors && authors.includes(nameLower)) || (relator && relator.includes(nameLower))) {
                    if (!p.proposicoesRelacionadas.includes(propDoc.id)) {
                        p.proposicoesRelacionadas.push(propDoc.id);
                        console.log(`   ✅ ${p.nome} → ${propDoc.id}`);
                    }
                }
            }
        }
    } catch (e: any) {
        console.error('⚠️ Falha ao associar proposições (banco vazio ou erro leitura):', e.message);
    }
}

async function main() {
    console.log('═'.repeat(60));
    console.log('🌱 SEED PARLAMENTARES (Direct Cloud Client)');
    console.log('═'.repeat(60));

    const [senadores, deputados] = await Promise.all([
        fetchSenadoresAtuais(),
        fetchDeputadosAtuais()
    ]);

    const all = [...senadores, ...deputados];
    console.log(`\n📊 ${senadores.length} senadores + ${deputados.length} deputados = ${all.length} total`);

    // Associate with monitored propositions
    await associatePropositions(all);

    // Save to Firestore
    console.log('\n💾 Salvando no Firestore (fnp-db)...');
    let batch = db.batch();
    let count = 0;

    for (const p of all) {
        const docRef = db.collection('parlamentares').doc(p.id);
        batch.set(docRef, {
            ...p,
            createdAt: new Date(), // Using native Date
        }, { merge: true });
        count++;

        // Firestore batch max = 500
        if (count % 100 === 0) {
            await batch.commit();
            console.log(`   💾 Batch ${count} salvo.`);
            batch = db.batch();
        }
    }

    await batch.commit();
    console.log(`\n✅ ${count} parlamentares salvos no Firestore.`);
    console.log('🏁 Seed concluído.');
}

main().catch(err => { console.error('💥 Fatal:', err); process.exit(1); });
