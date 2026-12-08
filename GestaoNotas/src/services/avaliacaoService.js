// src/services/avaliacaoService.js
import {
    collection,
    doc,
    addDoc,
    updateDoc,
    deleteDoc,
    serverTimestamp,
} from "firebase/firestore";
import { db } from "../config/firebaseConfig";
import { COLECOES } from "../utils/constants";
import { listarPorFiltros, apagarPorConsulta } from "./firestoreUtils";

export function listarAvaliacoes(turmaId, professorId) {
    return listarPorFiltros(COLECOES.AVALIACOES, [
        ["turmaId", "==", turmaId],
        ["professorId", "==", professorId],
    ]);
}

export async function criarAvaliacao(dados) {
    const ref = await addDoc(collection(db, COLECOES.AVALIACOES), {
        ...dados,
        criadoEm: serverTimestamp(),
    });
    return ref.id;
}

export function atualizarAvaliacao(id, dados) {
    return updateDoc(doc(db, COLECOES.AVALIACOES, id), dados);
}

export function excluirAvaliacao(id) {
    return deleteDoc(doc(db, COLECOES.AVALIACOES, id));
}

export function excluirAvaliacoesDaTurma(turmaId, professorId) {
    return apagarPorConsulta(COLECOES.AVALIACOES, [
        ["turmaId", "==", turmaId],
        ["professorId", "==", professorId],
    ]);
}