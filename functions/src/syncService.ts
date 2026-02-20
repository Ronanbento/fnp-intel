
import * as admin from 'firebase-admin';
import * as functions from 'firebase-functions';
import { LegislativeClient } from './legislativeClient';
import { LegislativeScraper } from './scraper';
import { RssService } from './rssService';
import { Proposition } from './types';

// Initialize Admin if not already done
if (!admin.apps.length) {
    admin.initializeApp();
}

const db = admin.firestore();
const client = new LegislativeClient();
const scraper = new LegislativeScraper();
const rss = new RssService();

export const syncPropositionsObj = functions.pubsub.schedule('every 60 minutes').onRun(async (context) => {
    console.log('🔄 Starting Proposition Sync...');

    // 1. Get all propositions
    const snapshot = await db.collection('propositions').get();
    const propositions = snapshot.docs.map(doc => doc.data() as Proposition);

    console.log(`Found ${propositions.length} propositions to sync.`);

    for (const prop of propositions) {
        try {
            console.log(`Processing ${prop.displayName}...`);
            let updates: any = {};
            const now = new Date();

            // 2. API Sync (Cold Data) - Only if missing or old (> 24h)
            // Extract type, number, year from ID or fields
            const { type, number, year } = prop;

            if (prop.house === 'CAMARA') {
                const apiData = await client.fetchCamaraProposition(type, number, year);
                if (apiData) {
                    updates.apiData = {
                        camaraId: apiData.id,
                        ementa: apiData.ementa,
                        uri: apiData.uri,
                        updatedAt: now
                    };
                    // Update main status if scraping fails/is not used
                    if (!prop.shortSummary) updates.shortSummary = apiData.ementa;
                }
                // 3. Scraping (Hot Data)
                if (updates.apiData?.camaraId) {
                    const scrapeData = await scraper.scrapeCamara(updates.apiData.camaraId);
                    if (scrapeData) {
                        updates.liveData = scrapeData;
                        updates.currentStatus = scrapeData.realStatus; // Truth
                    }
                }

            } else if (prop.house === 'SENADO') {
                const apiData = await client.fetchSenadoProposition(type, number, year);
                if (apiData) {
                    updates.apiData = {
                        senadoId: apiData.CodigoMateria,
                        ementa: apiData.EmentaMateria,
                        updatedAt: now,
                        authors: apiData.Autoria?.Autor?.map(a => a.NomeAutor).join(', ')
                    };
                }
                // 3. Scraping (Hot Data)
                if (updates.apiData?.senadoId) {
                    const scrapeData = await scraper.scrapeSenado(updates.apiData.senadoId);
                    if (scrapeData) {
                        updates.liveData = scrapeData;
                        updates.currentStatus = scrapeData.realStatus;
                    }
                }
            }

            // 4. RSS News (Context)
            // const news = await rss.fetchLegislativeNews(prop.displayName + ' ' + prop.theme);
            // updates.news = news; // If we add a news field

            // 5. Save updates
            if (Object.keys(updates).length > 0) {
                await db.collection('propositions').doc(prop.id).update(updates);
                console.log(`✅ Updated ${prop.displayName}`);
            }

        } catch (error) {
            console.error(`❌ Error syncing ${prop.displayName}:`, error);
        }
    }

    console.log('🏁 Sync completed.');
    return null;
});

// Manual trigger for testing
export const manualSync = functions.https.onRequest(async (req, res) => {
    // Logic to trigger sync manually
    // checking for auth etc.
    res.send("Sync started (check logs)");
    // await syncPropositionsLogic()... call logic if separated
});
