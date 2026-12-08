import Turma from "../models/Turma";
import * as turmaService from "../services/turmaService";

export function listarTurmasDoProfessor(professorId) {
    if (!professorId) throw new Error("Sessão do professor inválida.");
    return turmaService.listarTurmas(professorId);
}

export async function criarTurma(dados, professorId) {
    const turma = new Turma({ ...dados, professorId });
    const erros = turma.validar();
    if (erros.length) throw new Error(erros.join("\n"));
    return turmaService.criarTurma(turma.toFirestore());
}

export function buscarTurma(turmaId) {
    return turmaService.buscarTurma(turmaId);
}

export function excluirTurma(turmaId) {
    return turmaService.excluirTurma(turmaId);
}
