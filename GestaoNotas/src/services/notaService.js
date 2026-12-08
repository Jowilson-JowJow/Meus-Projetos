// src/services/notaService.js
import { doc, setDoc, deleteDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../config/firebaseConfig";
import { COLECOES } from "../utils/constants";
import { listarPorFiltros, apagarPorConsulta, gravarEmLotes } from "./firestoreUtils";

// Todas as notas de uma turma (de todos os alunos, avaliações e bimestres)
export function listarNotasDaTurma(turmaId, professorId) {
    return listarPorFiltros(COLECOES.NOTAS, [
        ["turmaId", "==", turmaId],
        ["professorId", "==", professorId],
    ]);
}

// Cria OU edita: como o id da nota é fixo (turma_aluno_avaliação), gravar de novo
// no mesmo id apenas substitui o valor.
export function salvarNota(id, dados) {
    return setDoc(doc(db, COLECOES.NOTAS, id), {
        ...dados,
        atualizadoEm: serverTimestamp(),
    });
}

// itens: [{ id, dados }]
export function salvarNotasEmLote(itens) {
    return gravarEmLotes(COLECOES.NOTAS, itens, { atualizadoEm: serverTimestamp() });
}

// Atenção: só chame para notas que já existem (o Controller garante isso).
export function removerNota(id) {
    return deleteDoc(doc(db, COLECOES.NOTAS, id));
}

export function excluirNotasDoAluno(alunoId, turmaId, professorId) {
    return apagarPorConsulta(COLECOES.NOTAS, [
        ["alunoId", "==", alunoId],
        ["turmaId", "==", turmaId],
        ["professorId", "==", professorId],
    ]);
}

export function excluirNotasDaAvaliacao(avaliacaoId, turmaId, professorId) {
    return apagarPorConsulta(COLECOES.NOTAS, [
        ["avaliacaoId", "==", avaliacaoId],
        ["turmaId", "==", turmaId],
        ["professorId", "==", professorId],
    ]);
}

export function excluirNotasDaTurma(turmaId, professorId) {
    return apagarPorConsulta(COLECOES.NOTAS, [
        ["turmaId", "==", turmaId],
        ["professorId", "==", professorId],
    ]);
}
