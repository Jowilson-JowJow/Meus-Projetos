// src/services/alunoService.js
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
import { listarPorFiltros, apagarPorConsulta, gravarEmLotes } from "./firestoreUtils";

export function listarAlunos(turmaId, professorId) {
    return listarPorFiltros(COLECOES.ALUNOS, [
        ["turmaId", "==", turmaId],
        ["professorId", "==", professorId],
    ]);
}

export async function criarAluno(dados) {
    const ref = await addDoc(collection(db, COLECOES.ALUNOS), {
        ...dados,
        criadoEm: serverTimestamp(),
    });
    return ref.id;
}

// Usado na importação do Excel: grava muitos alunos de uma vez. Retorna a quantidade.
export function criarAlunosEmLote(listaDeDados) {
    return gravarEmLotes(
        COLECOES.ALUNOS,
        listaDeDados.map((dados) => ({ dados })),
        { criadoEm: serverTimestamp() }
    );
}

export function atualizarAluno(id, dados) {
    return updateDoc(doc(db, COLECOES.ALUNOS, id), dados);
}

export function excluirAluno(id) {
    return deleteDoc(doc(db, COLECOES.ALUNOS, id));
}

export function excluirAlunosDaTurma(turmaId, professorId) {
    return apagarPorConsulta(COLECOES.ALUNOS, [
        ["turmaId", "==", turmaId],
        ["professorId", "==", professorId],
    ]);
}