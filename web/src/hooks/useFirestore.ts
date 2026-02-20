'use client';

import { useState, useEffect } from 'react';
import {
    collection, query, onSnapshot, doc, orderBy,
    where, QueryConstraint, DocumentData
} from 'firebase/firestore';
import { db } from '@/lib/firebase';

/**
 * Hook para escutar uma coleção Firestore em tempo real (onSnapshot).
 * Quando um Cloud Function atualiza um doc, a UI reflete automaticamente.
 */
export function useCollection<T extends DocumentData>(
    collectionName: string,
    constraints: QueryConstraint[] = []
) {
    const [data, setData] = useState<T[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        setLoading(true);
        const q = query(collection(db, collectionName), ...constraints);

        const unsubscribe = onSnapshot(q,
            (snapshot) => {
                const items = snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data(),
                } as unknown as T));
                setData(items);
                setLoading(false);
            },
            (err) => {
                console.error(`[Firestore] Erro em ${collectionName}:`, err);
                setError(err.message);
                setLoading(false);
            }
        );

        return () => unsubscribe();
    }, [collectionName, JSON.stringify(constraints)]);

    return { data, loading, error };
}

/**
 * Hook para escutar um único documento Firestore em tempo real.
 */
export function useDocument<T extends DocumentData>(
    collectionName: string,
    docId: string | undefined
) {
    const [data, setData] = useState<T | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!docId) {
            setLoading(false);
            return;
        }

        const docRef = doc(db, collectionName, docId);
        const unsubscribe = onSnapshot(docRef,
            (snapshot) => {
                if (snapshot.exists()) {
                    setData({ id: snapshot.id, ...snapshot.data() } as unknown as T);
                } else {
                    setData(null);
                }
                setLoading(false);
            },
            (err) => {
                console.error(`[Firestore] Erro doc ${docId}:`, err);
                setError(err.message);
                setLoading(false);
            }
        );

        return () => unsubscribe();
    }, [collectionName, docId]);

    return { data, loading, error };
}

/**
 * Detecta se um campo mudou nos últimos N segundos (para animação de blink/glow).
 */
export function useUpdatedRecently(updatedAt: any, thresholdMs: number = 30000): boolean {
    const [isRecent, setIsRecent] = useState(false);

    useEffect(() => {
        if (!updatedAt) return;
        const ts = updatedAt?.toDate ? updatedAt.toDate().getTime() : new Date(updatedAt).getTime();
        const diff = Date.now() - ts;

        if (diff < thresholdMs) {
            setIsRecent(true);
            const timer = setTimeout(() => setIsRecent(false), thresholdMs - diff);
            return () => clearTimeout(timer);
        }
    }, [updatedAt, thresholdMs]);

    return isRecent;
}
