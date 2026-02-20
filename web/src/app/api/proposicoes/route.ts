/**
 * ═══════════════════════════════════════════════════════════
 * API Route: /api/proposicoes
 * ═══════════════════════════════════════════════════════════
 * 
 * GET — Lista proposições do Firestore com filtros opcionais
 * Query params: ?prioridade=ALTA&casa=CAMARA&tema=Finanças&limit=50
 */

import { NextRequest, NextResponse } from 'next/server';
import { initAdmin } from '@/lib/firebase-admin';

export async function GET(req: NextRequest) {
    try {
        const db = initAdmin();
        const { searchParams } = new URL(req.url);

        // Parse filters
        const prioridade = searchParams.get('prioridade');
        const casa = searchParams.get('casa');
        const tema = searchParams.get('tema');
        const position = searchParams.get('position');
        const isPriority = searchParams.get('isPriority');
        const limit = Math.min(parseInt(searchParams.get('limit') || '100'), 200);

        let query: FirebaseFirestore.Query = db.collection('propositions');

        // Apply filters
        if (prioridade) query = query.where('priority', '==', prioridade.toUpperCase());
        if (casa) query = query.where('house', '==', casa.toUpperCase());
        if (position) query = query.where('fnpPosition', '==', position.toUpperCase());
        if (isPriority === 'true') query = query.where('isPriority', '==', true);

        query = query.limit(limit);

        const snapshot = await query.get();

        let propositions = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            // Sanitize timestamps
            updatedAt: doc.data().updatedAt?.toDate?.()?.toISOString?.() || null,
            lastSyncAt: doc.data().lastSyncAt?.toDate?.()?.toISOString?.() || null,
            lastEnrichedAt: doc.data().lastEnrichedAt?.toDate?.()?.toISOString?.() || null,
        }));

        // Client-side tema filter (tema is free text, not indexed)
        if (tema) {
            const temaLower = tema.toLowerCase();
            propositions = propositions.filter((p: any) =>
                (p.theme || '').toLowerCase().includes(temaLower)
            );
        }

        return NextResponse.json({
            total: propositions.length,
            data: propositions
        });

    } catch (e: any) {
        console.error("❌ /api/proposicoes error:", e);
        return NextResponse.json({
            error: "Erro ao buscar proposições",
            details: e.message
        }, { status: 500 });
    }
}
