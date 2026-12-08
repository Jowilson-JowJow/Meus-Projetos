// src/services/turmaService.js
import {
    collection,
    doc,
    addDoc,
    getDoc,
    updateDoc,
    deleteDoc,
    serverTimestamp,
} from "firebase/firestore";
import { db } from "../config/firebaseConfig";
import { COLECOES } from "../utils/constants";
import { listarPorFiltros, docParaObjeto } from "./firestoreUtils";

// Retorna o id da turma criada
export async function criarTurma(dados) {
    const ref = await addDoc(collection(db, COLECOES.TURMAS), {
        ...dados,
        criadoEm: serverTimestamp(),
    });
    return ref.id;
}

// Sempre filtra por professorId (as regras de segurança exigem isso)
export function listarTurmas(professorId) {
    return listarPorFiltros(COLECOES.TURMAS, [["professorId", "==", professorId]]);
}

export async function buscarTurma(id) {
    const snapshot = await getDoc(doc(db, COLECOES.TURMAS, id));
    return snapshot.exists() ? docParaObjeto(snapshot) : null;
}

export function atualizarTurma(id, dados) {
    return updateDoc(doc(db, COLECOES.TURMAS, id), dados);
}

// Apaga só o documento da turma. Alunos, avaliações e notas são apagados
// pelo TurmaController (que chama os outros Services).
export function excluirTurma(id) {
    return deleteDoc(doc(db, COLECOES.TURMAS, id));
}