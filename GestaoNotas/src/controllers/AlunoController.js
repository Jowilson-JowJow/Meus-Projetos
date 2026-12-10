import Aluno from "../models/Aluno";
import * as alunoService from "../services/alunoService";
import { escolherArquivo, lerAlunosDoArquivo } from "../services/excelService";
import { STATUS_ALUNO, TIPOS_AVALIACAO } from "../utils/constants";
import { buscarTurma } from "../services/turmaService";
import { listarAvaliacoes } from "../services/avaliacaoService";
import { listarNotasDaTurma } from "../services/notaService";
import { listarPontosExtrasDaTurma } from "../services/pontosExtrasService";
import { salvarHistoricoAcademico } from "../services/historicoService";
import { calcularBoletimAluno } from "../models/CalculoMedias";

export function listarAlunosDaTurma(turmaId, professorId) {
    if (!turmaId || !professorId) throw new Error("Turma ou professor inválido.");
    return alunoService.listarAlunos(turmaId, professorId).then((alunos) =>
        Aluno.ordenar(alunos.map((aluno) => new Aluno({ ...aluno, id: aluno.id })))
    );
}

export function lerImportacaoDeAlunos(arquivo) {
    return lerAlunosDoArquivo(arquivo);
}

export function escolherArquivoDeAlunos() {
    return escolherArquivo();
}

export async function salvarAlunosImportados(alunos, turmaId, professorId) {
    if (!Array.isArray(alunos) || alunos.length === 0) throw new Error("Não há alunos válidos para importar.");
    if (!turmaId || !professorId) throw new Error("Turma ou professor inválido.");

    const existentes = await alunoService.listarAlunos(turmaId, professorId);
    let proximaChamada = Math.max(0, ...existentes.map((aluno) => Number(aluno.numeroChamada) || 0), ...alunos.map((aluno) => Number(aluno.numeroChamada) || 0)) + 1;
    const documentos = alunos.map((dados) => {
        const numeroChamada = dados.numeroChamada == null || dados.numeroChamada === ""
            ? proximaChamada++
            : Number(dados.numeroChamada);
        const aluno = new Aluno({
            ...dados,
            professorId,
            turmaId,
            numeroChamada,
            status: dados.status ?? STATUS_ALUNO.ATIVO,
            dataEntrada: new Date().toISOString(),
            dataSaida: dados.dataSaida ?? null,
            dataMovimentacao: dados.dataSaida ?? null,
            origem: "planilha",
        });
        const erros = aluno.validar();
        if (erros.length) throw new Error(`${aluno.nome}: ${erros.join(" ")}`);
        return aluno.toFirestore();
    });

    return alunoService.criarAlunosEmLote(documentos);
}

export function alterarSituacaoAluno(alunoId, status, professorId) {
    if (!Object.values(STATUS_ALUNO).includes(status)) throw new Error("Situação do aluno inválida.");
    return alunoService.atualizarAluno(alunoId, {
        status,
        dataSaida: status === STATUS_ALUNO.ATIVO ? null : new Date().toISOString(),
        ...(status === STATUS_ALUNO.ATIVO ? {} : { dataMovimentacao: new Date().toISOString() }),
        atualizadoPor: professorId,
    });
}

export async function atualizarNomeAluno(alunoId, turmaId, nome, matricula, professorId) {
    const alunos = await alunoService.listarAlunos(turmaId, professorId);
    const aluno = alunos.find((item) => item.id === alunoId);
    if (!aluno) throw new Error("O aluno não pertence a esta turma.");
    const atualizado = new Aluno({ ...aluno, nome, matricula });
    const erros = atualizado.validar();
    if (erros.length) throw new Error(erros.join("\n"));
    await alunoService.atualizarAluno(alunoId, {
        nome: atualizado.nome,
        matricula: atualizado.matricula,
        atualizadoPor: professorId,
    });
}

export async function cadastrarAlunoTransferido(dados, turmaId, professorId) {
    const alunos = await alunoService.listarAlunos(turmaId, professorId);
    const numeroChamada = Math.max(0, ...alunos.map((aluno) => Number(aluno.numeroChamada) || 0)) + 1;
    const aluno = new Aluno({
        ...dados,
        turmaId,
        professorId,
        numeroChamada,
        status: STATUS_ALUNO.ATIVO,
        origem: "transferencia",
        dataEntrada: new Date().toISOString(),
        dataMovimentacao: new Date().toISOString(),
    });
    const erros = aluno.validar();
    if (erros.length) throw new Error(erros.join("\n"));
    return alunoService.criarAluno(aluno.toFirestore());
}

/** Move um aluno entre turmas do mesmo professor e disciplina, arquivando as notas da origem. */
export async function remanejarAluno(alunoId, turmaOrigemId, turmaDestinoId, professorId) {
    if (turmaOrigemId === turmaDestinoId) throw new Error("Escolha uma turma diferente da atual.");
    const [origem, destino] = await Promise.all([buscarTurma(turmaOrigemId), buscarTurma(turmaDestinoId)]);
    if (!origem || !destino || origem.professorId !== professorId || destino.professorId !== professorId)
        throw new Error("O remanejamento só pode ser feito entre turmas do professor conectado.");
    if (origem.disciplina !== destino.disciplina || Number(origem.anoLetivo) !== Number(destino.anoLetivo))
        throw new Error("Para preservar o histórico, as turmas precisam ter a mesma disciplina e ano letivo.");

    const [alunos, alunosDestino, avaliacoes, notas, extras] = await Promise.all([
        alunoService.listarAlunos(turmaOrigemId, professorId),
        alunoService.listarAlunos(turmaDestinoId, professorId),
        listarAvaliacoes(turmaOrigemId, professorId),
        listarNotasDaTurma(turmaOrigemId, professorId),
        listarPontosExtrasDaTurma(turmaOrigemId, professorId),
    ]);
    const aluno = alunos.find((item) => item.id === alunoId);
    if (!aluno) throw new Error("O aluno não pertence à turma de origem.");
    if (aluno.status !== STATUS_ALUNO.ATIVO)
        throw new Error("Alunos que já saíram da turma não podem ser remanejados.");

    const notasDoAluno = notas.filter((item) => item.alunoId === alunoId);
    const notasMap = Object.fromEntries(notasDoAluno.map((item) => [item.avaliacaoId, Number(item.valor)]));
    const extrasMap = Object.fromEntries(
        extras.filter((item) => item.alunoId === alunoId).map((item) => [Number(item.bimestre), Number(item.valor)])
    );
    const boletim = calcularBoletimAluno(avaliacoes, notasMap, extrasMap, aluno.mediasAnteriores);
    const historicoNotas = notasDoAluno.map((nota) => {
        const avaliacao = avaliacoes.find((item) => item.id === nota.avaliacaoId);
        return {
            avaliacaoId: nota.avaliacaoId,
            avaliacao: avaliacao?.nome ?? "Avaliação",
            tipo: avaliacao?.tipo ?? TIPOS_AVALIACAO.NORMAL,
            bimestre: Number(nota.bimestre),
            valor: Number(nota.valor),
        };
    });
    const mediasAnteriores = { ...(aluno.mediasAnteriores ?? {}) };
    for (const [bimestre, resultado] of Object.entries(boletim.medias)) {
        if (resultado.completo && resultado.media !== null && resultado.media !== undefined)
            mediasAnteriores[bimestre] = resultado.media;
    }

    await salvarHistoricoAcademico({
        professorId,
        alunoId,
        nomeAluno: aluno.nome,
        numeroChamadaOrigem: aluno.numeroChamada ?? null,
        turmaOrigemId,
        turmaOrigemNome: origem.nome,
        turmaDestinoId,
        turmaDestinoNome: destino.nome,
        disciplina: origem.disciplina,
        anoLetivo: Number(origem.anoLetivo),
        notas: historicoNotas,
        medias: Object.fromEntries(Object.entries(boletim.medias).map(([bimestre, item]) => [bimestre, item.media])),
        mediasDetalhadas: boletim.medias,
        mediaAnual: boletim.mediaAnual,
        statusAcademico: boletim.status,
    });

    const numeroChamada = Math.max(0, ...alunosDestino.map((item) => Number(item.numeroChamada) || 0)) + 1;
    await alunoService.atualizarAluno(alunoId, {
        turmaId: turmaDestinoId,
        numeroChamada,
        status: STATUS_ALUNO.ATIVO,
        dataEntrada: new Date().toISOString(),
        dataMovimentacao: new Date().toISOString(),
        dataSaida: null,
        mediasAnteriores,
        turmaAnteriorId: turmaOrigemId,
        origem: "remanejamento",
    });
    return alunoId;
}
