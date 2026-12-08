import Avaliacao from "../models/Avaliacao";
import * as avaliacaoService from "../services/avaliacaoService";
import * as turmaService from "../services/turmaService";
import * as notaService from "../services/notaService";
import { TIPOS_AVALIACAO } from "../utils/constants";

export function listarAvaliacoesDaTurma(turmaId, professorId) {
    return avaliacaoService.listarAvaliacoes(turmaId, professorId);
}

export async function criarAvaliacao(dados, professorId) {
    if (!Object.values(TIPOS_AVALIACAO).includes(dados.tipo))
        throw new Error("Escolha se a avaliação é normal, protegida ou de recuperação.");
    const turma = await turmaService.buscarTurma(dados.turmaId);
    if (!turma || turma.professorId !== professorId) throw new Error("Esta turma não pertence ao professor conectado.");

    const avaliacao = new Avaliacao({ ...dados, professorId });
    const erros = avaliacao.validar();
    if (erros.length) throw new Error(erros.join("\n"));

    const existentes = (await avaliacaoService.listarAvaliacoes(avaliacao.turmaId, professorId))
        .filter((item) => Number(item.bimestre) === avaliacao.bimestre);
    const regulares = existentes.filter((item) => item.tipo !== TIPOS_AVALIACAO.RECUPERACAO);
    const protegidas = existentes.filter((item) => item.tipo === TIPOS_AVALIACAO.PROTEGIDA);
    const recuperacoes = existentes.filter((item) => item.tipo === TIPOS_AVALIACAO.RECUPERACAO);

    if (avaliacao.tipo === TIPOS_AVALIACAO.RECUPERACAO && recuperacoes.length >= 1)
        throw new Error("Já existe uma avaliação de recuperação neste bimestre.");
    if (avaliacao.tipo === TIPOS_AVALIACAO.PROTEGIDA && protegidas.length >= 1)
        throw new Error("Já existe uma avaliação protegida neste bimestre.");
    if (avaliacao.tipo !== TIPOS_AVALIACAO.RECUPERACAO && regulares.length >= 3)
        throw new Error("Cada bimestre pode ter no máximo três avaliações regulares.");

    return avaliacaoService.criarAvaliacao(avaliacao.toFirestore());
}

export async function excluirAvaliacao(avaliacaoId, turmaId, professorId) {
    const turma = await turmaService.buscarTurma(turmaId);
    if (!turma || turma.professorId !== professorId) throw new Error("Esta turma não pertence ao professor conectado.");
    await notaService.excluirNotasDaAvaliacao(avaliacaoId, turmaId, professorId);
    return avaliacaoService.excluirAvaliacao(avaliacaoId);
}
