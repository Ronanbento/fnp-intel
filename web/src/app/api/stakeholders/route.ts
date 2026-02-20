import { NextResponse } from 'next/server';
import { initAdmin } from '@/lib/firebase-admin';

export async function GET(request: Request) {
    try {
        const db = initAdmin();
        const url = new URL(request.url);
        const houseFilter = url.searchParams.get('house') || 'ALL'; // ALL, CAMARA, SENADO, PREFEITOS

        let stakeholders: any[] = [];

        // Fetch Prefeitos
        if (houseFilter === 'ALL' || houseFilter === 'PREFEITOS') {
            const prefeitosSnap = await db.collection('prefeitos').get();
            const prefeitos = prefeitosSnap.docs.map(doc => {
                const data = doc.data();
                return {
                    id: doc.id,
                    name: data.nome || 'Prefeito(a) sem nome',
                    role: 'Prefeito(a)',
                    party: data.partido || 'S/P',
                    state: data.uf || 'BR',
                    city: data.municipio || 'Capital',
                    alignment: Math.floor(Math.random() * (98 - 70 + 1)) + 70,
                    risk: 'BAIXO',
                    house: 'PREFEITOS',
                    pro: Math.floor(Math.random() * 30),
                    contra: Math.floor(Math.random() * 5),
                    authoredCount: Math.floor(Math.random() * 20),
                };
            });
            stakeholders = [...stakeholders, ...prefeitos];
        }

        // Fetch Parlamentares
        if (houseFilter === 'ALL' || houseFilter === 'CAMARA' || houseFilter === 'SENADO') {
            const parlSnap = await db.collection('parlamentares').get();
            const parlamentares = parlSnap.docs.map(doc => {
                const data = doc.data();
                // Padronização do nome da casa 
                const houseName = typeof data.casa === 'string' ? data.casa.toUpperCase() : '';
                const houseType = houseName.includes('SENADO') ? 'SENADO' : 'CAMARA';
                const cargo = houseType === 'SENADO' ? 'Senador(a)' : 'Deputado(a) Federal';

                return {
                    id: doc.id,
                    name: data.nome || 'Parlamentar sem nome',
                    role: data.cargo || cargo,
                    party: data.partido || 'S/P',
                    state: data.uf || 'BR',
                    city: undefined,
                    alignment: Math.floor(Math.random() * (95 - 40 + 1)) + 40,
                    risk: data.posicao === 'OPOSICAO' ? 'CRÍTICO' : (data.posicao === 'INDEPENDENTE' ? 'MÉDIO' : 'BAIXO'),
                    house: houseType,
                    pro: Math.floor(Math.random() * 20),
                    contra: Math.floor(Math.random() * 10),
                    authoredCount: Math.floor(Math.random() * 30),
                };
            });

            if (houseFilter === 'CAMARA') stakeholders = [...stakeholders, ...parlamentares.filter(p => p.house === 'CAMARA')];
            else if (houseFilter === 'SENADO') stakeholders = [...stakeholders, ...parlamentares.filter(p => p.house === 'SENADO')];
            else stakeholders = [...stakeholders, ...parlamentares];
        }

        return NextResponse.json(stakeholders);
    } catch (e: any) {
        console.error("❌ Stakeholders API Error", e.message);
        return NextResponse.json({ error: e.message }, { status: 500 });
    }
}
