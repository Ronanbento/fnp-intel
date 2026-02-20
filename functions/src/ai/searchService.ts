
import { generateEmbedding } from './vertexService';
import { requestFirestore } from '../utils/firestoreRest';

const PROJECT_ID = "fnp-intel-monitor";
const DATABASE_ID = "default";

export interface SearchResult {
    id: string;
    text: string;
    score: number;
    source: string;
    full_hierarchy?: string;
    context?: any;
    type: string;
}

/**
 * Busca semântica na base de conhecimento (RAG) via Firestore Vector Search
 */
export async function searchSimilar(query: string, limit: number = 8): Promise<SearchResult[]> {
    try {
        const queryVector = await generateEmbedding(query);

        const response = await requestFirestore({
            method: 'POST',
            path: `projects/${PROJECT_ID}/databases/${DATABASE_ID}/documents:runQuery`,
            body: {
                structuredQuery: {
                    from: [{ collectionId: 'knowledge_base' }],
                    findNearest: {
                        vectorField: { fieldPath: 'embedding' },
                        queryVector: {
                            mapValue: {
                                fields: {
                                    value: {
                                        arrayValue: {
                                            values: queryVector.map(v => ({ doubleValue: v }))
                                        }
                                    },
                                    __type__: { stringValue: "__vector__" }
                                }
                            }
                        },
                        distanceMeasure: 'COSINE',
                        limit: limit
                    }
                }
            }
        });

        const results: SearchResult[] = [];

        if (Array.isArray(response)) {
            response.forEach((item: any) => {
                if (item.document) {
                    const doc = parseDocumentRest(item.document);
                    results.push({
                        id: doc._id,
                        text: doc.text || "",
                        source: doc.source || "",
                        full_hierarchy: doc.full_hierarchy,
                        context: doc.context,
                        type: doc.type,
                        score: 0
                    });
                }
            });
        }

        return results;

    } catch (e: any) {
        console.error("❌ Erro na busca semântica (REST + Vertex):", e.message);
        if (e.message.includes("FAILED_PRECONDITION")) {
            console.error("⚠️ Índice vetorial ausente.");
        }
        throw e;
    }
}

function parseDocumentRest(doc: any): any {
    const fields = doc.fields || {};
    const obj: any = { _id: doc.name.split('/').pop() };
    for (const [key, val] of Object.entries(fields)) {
        obj[key] = parseValueRest(val);
    }
    return obj;
}

function parseValueRest(val: any): any {
    if (val.stringValue !== undefined) return val.stringValue;
    if (val.integerValue !== undefined) return parseInt(val.integerValue);
    if (val.doubleValue !== undefined) return parseFloat(val.doubleValue);
    if (val.booleanValue !== undefined) return val.booleanValue;
    if (val.timestampValue !== undefined) return val.timestampValue;
    if (val.arrayValue !== undefined) return (val.arrayValue.values || []).map(parseValueRest);
    if (val.mapValue !== undefined) {
        const map: any = {};
        for (const [k, v] of Object.entries((val.mapValue.fields || {}) as any)) {
            map[k] = parseValueRest(v);
        }
        return map;
    }
    return null;
}
