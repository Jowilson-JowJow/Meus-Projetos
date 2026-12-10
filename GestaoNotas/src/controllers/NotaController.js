import Nota from "../models/Nota";
import * as notaService from "../services/notaService";
import * as extraService from "../services/pontosExtrasService";
import { parseNumero } from "../utils/validators";
import { STATUS_ALUNO } from "../utils/constants";

export function listarNotasDaTurma(turmaId, professorId) {
    return notaService.listarNotasDaTurma(turmaId, professorId);
}

export async function salvarNotasDaAvaliacao(avaliacao, valoresPorAluno, alunos, professorId) {
    if (!avaliacao?.id || !avaliacao?.turmaId || avaliacao.professorId !== professorId)
        throw new Error("Avaliação ou professor inválido.");

    const itens = [];
    for (const aluno of alunos) {
        if (aluno.turmaId !== avaliacao.turmaId || aluno.status !== STATUS_ALUNO.ATIVO)
            continue;
        const texto = valoresPorAluno?.[aluno.id];
        if (String(texto ?? "").trim() === "") continue;
        const valor = parseNumero(texto);
        const nota = new Nota({
            professorId,
            turmaId: avaliacao.turmaId,
            alunoId: aluno.id,
            avaliacaoId: avaliacao.id,
            bimestre: avaliacao.bimestre,
            valor,
        });
        const erros = nota.validar(10);
        if (erros.length) throw new Error(`${aluno.nome}: ${erros.join(" ")}`);
        itens.push({ id: nota.id, dados: nota.toFirestore() });
    }

    if (itens.length === 0) throw new Error("Informe pelo menos uma nota válida.");
    await notaService.salvarNotasEmLote(itens);
    return itens.length;
}

export async function salvarNotasDoBimestre(avaliacoes, valoresPorAluno, alunos, professorId) {
    if (!Array.isArray(avaliacoes) || avaliacoes.length === 0)
        throw new Error("Cadastre ao menos uma avaliação neste bimestre.");
    const itens = [];
    for (const avaliacao of avaliacoes) {
        if (!avaliacao?.id || !avaliacao?.turmaId || avaliacao.professorId !== professorId)
            throw new Error("Avaliação ou professor inválido.");
        for (const aluno of alunos) {
            if (aluno.turmaId !== avaliacao.turmaId || aluno.status !== STATUS_ALUNO.ATIVO) continue;
            const texto = valoresPorAluno?.[aluno.id]?.[avaliacao.id];
            if (String(texto ?? "").trim() === "") continue;
            const nota = new Nota({
                professorId,
                turmaId: avaliacao.turmaId,
                alunoId: aluno.id,
                avaliacaoId: avaliacao.id,
                bimestre: avaliacao.bimestre,
                valor: parseNumero(texto),
            });
            const erros = nota.validar(10);
            if (erros.length) throw new Error(`${aluno.nome} • ${avaliacao.nome}: ${erros.join(" ")}`);
            itens.push({ id: nota.id, dados: nota.toFirestore() });
        }
    }
    if (itens.length === 0) throw new Error("Informe pelo menos uma nota válida.");
    await notaService.salvarNotasEmLote(itens);
    return itens.length;
}

export async function salvarPontosExtras(turmaId, alunoId, bimestre, professorId, textoValor) {
    const valor = parseNumero(textoValor);
    if (valor === null || valor < 0)
        throw new Error("Os pontos extras devem ser um número igual ou maior que zero.");
    return extraService.salvarPontosExtras(turmaId, alunoId, bimestre, professorId, valor);
}

export function listarPontosExtrasDaTurma(turmaId, professorId) {
    return extraService.listarPontosExtrasDaTurma(turmaId, professorId);
}
