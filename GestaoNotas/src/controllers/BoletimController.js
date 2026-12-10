import { calcularBoletimAluno } from "../models/CalculoMedias";
import { listarAlunos } from "../services/alunoService";
import { listarAvaliacoes } from "../services/avaliacaoService";
import { listarNotasDaTurma } from "../services/notaService";
import { listarPontosExtrasDaTurma } from "../services/pontosExtrasService";
import { buscarTurma } from "../services/turmaService";
import Aluno from "../models/Aluno";
import { listarHistoricoDeEntrada, listarHistoricoDeSaida } from "../services/historicoService";
import { BIMESTRES } from "../utils/constants";

export async function gerarBoletimDaTurma(turmaId, professorId) {
    const turma = await buscarTurma(turmaId);
    if (!turma || turma.professorId !== professorId) throw new Error("Esta turma não pertence ao professor conectado.");

    const [alunosBrutos, avaliacoes, notas, extras, historicosEntrada, historicosSaida] = await Promise.all([
        listarAlunos(turmaId, professorId),
        listarAvaliacoes(turmaId, professorId),
        listarNotasDaTurma(turmaId, professorId),
        listarPontosExtrasDaTurma(turmaId, professorId),
        listarHistoricoDeEntrada(turmaId, professorId),
        listarHistoricoDeSaida(turmaId, professorId),
    ]);
    const alunos = Aluno.ordenar(alunosBrutos.map((aluno) => new Aluno({ ...aluno, id: aluno.id })));

    const resultado = alunos.map((aluno) => {
        const notasMap = Object.fromEntries(
            notas.filter((nota) => nota.alunoId === aluno.id).map((nota) => [nota.avaliacaoId, Number(nota.valor)])
        );
        const extrasMap = Object.fromEntries(
            extras.filter((item) => item.alunoId === aluno.id).map((item) => [Number(item.bimestre), Number(item.valor)])
        );
        return {
            ...aluno,
            situacaoMatricula: aluno.status,
            ...calcularBoletimAluno(avaliacoes, notasMap, extrasMap, aluno.mediasAnteriores),
            notasMap,
            historicoNotas: historicosEntrada
                .filter((historico) => historico.alunoId === aluno.id)
                .flatMap((historico) => historico.notas ?? []),
        };
    });

    const idsAtuais = new Set(alunos.map((aluno) => aluno.id));
    const saidasPorAluno = new Map();
    for (const historico of historicosSaida) {
        if (idsAtuais.has(historico.alunoId)) continue;
        const anterior = saidasPorAluno.get(historico.alunoId);
        const criadoEm = historico.criadoEm?.seconds ?? 0;
        const anteriorEm = anterior?.criadoEm?.seconds ?? -1;
        if (!anterior || criadoEm >= anteriorEm) saidasPorAluno.set(historico.alunoId, historico);
    }
    for (const historico of saidasPorAluno.values()) {
        const mediasDetalhadas = historico.mediasDetalhadas ?? Object.fromEntries(
            BIMESTRES.map((bimestre) => [bimestre, { media: historico.medias?.[bimestre] ?? null, completo: historico.medias?.[bimestre] != null }])
        );
        resultado.push({
            id: `historico_${historico.id}`,
            alunoId: historico.alunoId,
            nome: historico.nomeAluno,
            numeroChamada: historico.numeroChamadaOrigem,
            status: historico.statusAcademico,
            situacaoMatricula: "remanejado",
            medias: mediasDetalhadas,
            mediaAnual: historico.mediaAnual,
            mediaAnualParcial: null,
            completo: historico.mediaAnual != null,
            notasMap: Object.fromEntries((historico.notas ?? []).map((nota) => [nota.avaliacaoId, nota.valor])),
            historicoNotas: historico.notas ?? [],
            historico: true,
            dataMovimentacao: historico.criadoEm?.toDate?.()?.toISOString()
                ?? (historico.criadoEm?.seconds ? new Date(historico.criadoEm.seconds * 1000).toISOString() : null),
            turmaDestinoNome: historico.turmaDestinoNome ?? null,
        });
    }
    return { turma, avaliacoes, alunos: resultado };
}

export async function exportarRelatorioDaTurma(relatorio, bimestre = null) {
    const { exportarBoletimExcel } = await import("../services/excelService");
    return exportarBoletimExcel(relatorio, bimestre);
}
