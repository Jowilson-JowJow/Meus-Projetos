import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../config/firebaseConfig";
import { COLECOES } from "../utils/constants";
import { listarPorFiltros } from "./firestoreUtils";

export function salvarHistoricoAcademico(dados) {
    return addDoc(collection(db, COLECOES.HISTORICO), {
        ...dados,
        criadoEm: serverTimestamp(),
    });
}

export function listarHistoricoDeEntrada(turmaId, professorId) {
    return listarPorFiltros(COLECOES.HISTORICO, [
        ["turmaDestinoId", "==", turmaId],
        ["professorId", "==", professorId],
    ]);
}

export function listarHistoricoDeSaida(turmaId, professorId) {
    return listarPorFiltros(COLECOES.HISTORICO, [
        ["turmaOrigemId", "==", turmaId],
        ["professorId", "==", professorId],
    ]);
}
