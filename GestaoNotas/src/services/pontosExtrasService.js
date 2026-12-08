import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../config/firebaseConfig";
import { COLECOES } from "../utils/constants";
import { docParaObjeto, listarPorFiltros } from "./firestoreUtils";

export function idPontosExtras(turmaId, alunoId, bimestre) {
    return `${turmaId}_${alunoId}_b${bimestre}`;
}

export function listarPontosExtrasDaTurma(turmaId, professorId) {
    return listarPorFiltros(COLECOES.PONTOS_EXTRAS, [
        ["turmaId", "==", turmaId],
        ["professorId", "==", professorId],
    ]);
}

export async function buscarPontosExtras(turmaId, alunoId, bimestre) {
    const id = idPontosExtras(turmaId, alunoId, bimestre);
    const snapshot = await getDoc(doc(db, COLECOES.PONTOS_EXTRAS, id));
    return snapshot.exists() ? docParaObjeto(snapshot) : null;
}

export function salvarPontosExtras(turmaId, alunoId, bimestre, professorId, valor) {
    const id = idPontosExtras(turmaId, alunoId, bimestre);
    return setDoc(doc(db, COLECOES.PONTOS_EXTRAS, id), {
        turmaId,
        alunoId,
        bimestre: Number(bimestre),
        professorId,
        valor: Number(valor),
        atualizadoEm: serverTimestamp(),
    });
}
