// src/services/firestoreUtils.js
// Funções auxiliares usadas por todos os Services do Firestore.

import {
    collection,
    doc,
    getDocs,
    query,
    where,
    writeBatch,
} from "firebase/firestore";
import { db } from "../config/firebaseConfig";

// O Firestore aceita no máximo 500 operações por lote; usamos 400 por segurança.
const TAMANHO_LOTE = 400;

// Transforma um documento do Firestore em { id, ...campos }
export function docParaObjeto(documento) {
    return { id: documento.id, ...documento.data() };
}

// Monta a consulta a partir de filtros no formato [["campo", "==", valor], ...]
// IMPORTANTE: filtros só com "==" não precisam de índice composto no Firestore.
function montarConsulta(colecao, filtros) {
    return query(
        collection(db, colecao),
        ...filtros.map(([campo, operador, valor]) => where(campo, operador, valor))
    );
}

export async function listarPorFiltros(colecao, filtros) {
    const snapshot = await getDocs(montarConsulta(colecao, filtros));
    return snapshot.docs.map(docParaObjeto);
}

// Apaga todos os documentos que atendem aos filtros. Retorna quantos foram apagados.
export async function apagarPorConsulta(colecao, filtros) {
    const snapshot = await getDocs(montarConsulta(colecao, filtros));
    const documentos = snapshot.docs;
    for (let i = 0; i < documentos.length; i += TAMANHO_LOTE) {
        const lote = writeBatch(db);
        documentos.slice(i, i + TAMANHO_LOTE).forEach((d) => lote.delete(d.ref));
        await lote.commit();
    }
    return documentos.length;
}

// Grava vários documentos de uma vez.
// itens: [{ id?: string, dados: {...} }]  (sem id, o Firestore cria um automaticamente)
// camposExtras: campos acrescentados a todos (ex.: { criadoEm: serverTimestamp() })
export async function gravarEmLotes(colecao, itens, camposExtras = {}) {
    for (let i = 0; i < itens.length; i += TAMANHO_LOTE) {
        const lote = writeBatch(db);
        itens.slice(i, i + TAMANHO_LOTE).forEach(({ id, dados }) => {
            const ref = id ? doc(db, colecao, id) : doc(collection(db, colecao));
            lote.set(ref, { ...dados, ...camposExtras });
        });
        await lote.commit();
    }
    return itens.length;
}