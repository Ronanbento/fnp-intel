/**
 * ═══════════════════════════════════════════════════════════
 * Trigger Sync Local — Carga Manual de Dados
 * ═══════════════════════════════════════════════════════════
 * 
 * Executa o syncServiceLocal.ts (versão @google-cloud/firestore).
 * Permite processar proposições, scraping e notícias localmente.
 * 
 * Uso: npx ts-node src/scripts/triggerSync.ts
 */

import { syncAllPropositionsLocal } from '../services/syncServiceLocal';

async function main() {
    try {
        await syncAllPropositionsLocal();
        console.log('✅ Sync Trigger Finalizado.');
    } catch (error) {
        console.error('❌ Erro no Sync Trigger:', error);
        process.exit(1);
    }
}

main();
