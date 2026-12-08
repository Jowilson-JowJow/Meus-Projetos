// Regras pedagógicas do sistema. As notas individuais permanecem como foram
// lançadas; somente as médias bimestral e anual são aproximadas para 0,5.

import { BIMESTRES, STATUS, TIPOS_AVALIACAO } from "../utils/constants";

const notaValida = (valor) => typeof valor === "number" && Number.isFinite(valor) && valor >= 0 && valor <= 10;

export function arredondarMeioPonto(valor) {
    if (valor === null || valor === undefined || !Number.isFinite(Number(valor))) return null;
    return Math.min(10, Math.max(0, Math.round((Number(valor) + Number.EPSILON) * 2) / 2));
}

export function arredondar(valor, casas = 2) {
    if (valor === null || valor === undefined || !Number.isFinite(Number(valor))) return null;
    const fator = 10 ** casas;
    return Math.round((Number(valor) + Number.EPSILON) * fator) / fator;
}

function notaLancada(notasMap, avaliacaoId) {
    const valor = notasMap?.[avaliacaoId];
    return notaValida(valor);
}

/**
 * Calcula a média de um bimestre para um aluno.
 * notasMap contém notas individuais, sem arredondamento; pontosExtras é um
 * acréscimo em pontos para esse aluno e bimestre.
 */
export function mediaBimestral(avaliacoesDoBimestre = [], notasMap = {}, pontosExtras = 0) {
    const regulares = avaliacoesDoBimestre.filter(
        (avaliacao) => avaliacao.tipo !== TIPOS_AVALIACAO.RECUPERACAO
    );
    const recuperacoes = avaliacoesDoBimestre.filter(
        (avaliacao) => avaliacao.tipo === TIPOS_AVALIACAO.RECUPERACAO
    );
    const lancadas = regulares.filter((avaliacao) => notaLancada(notasMap, avaliacao.id));

    if (lancadas.length === 0) {
        return {
            media: null,
            mediaSemExtras: null,
            pontosExtras: Number(pontosExtras) || 0,
            completo: false,
            notasConsideradas: [],
            recuperacaoAplicada: false,
            avaliacaoSubstituidaId: null,
            estruturaValida: regulares.length >= 2 && regulares.length <= 3 && recuperacoes.length <= 1,
        };
    }

    const protegidas = regulares.filter((avaliacao) => avaliacao.tipo === TIPOS_AVALIACAO.PROTEGIDA);
    let notasConsideradas = lancadas.map((avaliacao) => ({
        avaliacaoId: avaliacao.id,
        nome: avaliacao.nome,
        tipo: avaliacao.tipo ?? TIPOS_AVALIACAO.NORMAL,
        valor: notasMap[avaliacao.id],
    }));

    let recuperacaoAplicada = false;
    let avaliacaoSubstituidaId = null;
    const recuperacao = recuperacoes[0];
    if (recuperacao && recuperacoes.length === 1 && notaLancada(notasMap, recuperacao.id)) {
        const elegiveis = notasConsideradas.filter(
            (nota) => nota.tipo !== TIPOS_AVALIACAO.PROTEGIDA
        );
        const menorElegivel = elegiveis.reduce((menor, atual) =>
            !menor || atual.valor < menor.valor ? atual : menor, null);

        if (menorElegivel && notasMap[recuperacao.id] > menorElegivel.valor) {
            avaliacaoSubstituidaId = menorElegivel.avaliacaoId;
            notasConsideradas = notasConsideradas.map((nota) =>
                nota.avaliacaoId === avaliacaoSubstituidaId
                    ? { ...nota, valorOriginal: nota.valor, valor: notasMap[recuperacao.id], substituidaPorRecuperacao: true }
                    : nota
            );
            recuperacaoAplicada = true;
        }
    }

    const mediaSemExtrasExata =
        notasConsideradas.reduce((total, nota) => total + nota.valor, 0) / notasConsideradas.length;
    const extra = Number.isFinite(Number(pontosExtras)) ? Math.max(0, Number(pontosExtras)) : 0;
    const mediaSemExtras = mediaSemExtrasExata;
    const mediaComExtras = Math.min(10, mediaSemExtrasExata + extra);
    const estruturaValida =
        regulares.length >= 2 &&
        regulares.length <= 3 &&
        recuperacoes.length <= 1 &&
        protegidas.length <= 1;

    return {
        media: arredondarMeioPonto(mediaComExtras),
        mediaSemExtras,
        pontosExtras: extra,
        completo: estruturaValida && lancadas.length === regulares.length,
        estruturaValida,
        notasConsideradas,
        recuperacaoAplicada,
        avaliacaoSubstituidaId,
    };
}

export function mediasPorBimestre(avaliacoes = [], notasMap = {}, extrasMap = {}) {
    return Object.fromEntries(
        BIMESTRES.map((bimestre) => {
            const avaliacoesDoBimestre = avaliacoes.filter((avaliacao) => Number(avaliacao.bimestre) === bimestre);
            const resultado = mediaBimestral(
                avaliacoesDoBimestre,
                notasMap,
                extrasMap?.[bimestre] ?? 0
            );
            return [bimestre, resultado];
        })
    );
}

/** A média anual oficial só existe quando os quatro bimestres têm média. */
export function mediaAnual(mediasPorBimestre) {
    const itens = BIMESTRES.map((bimestre) => mediasPorBimestre?.[bimestre]);
    const valores = itens.map((item) => typeof item === "number" ? item : item?.media);
    const existentes = valores.filter((valor) => typeof valor === "number" && Number.isFinite(valor));
    const completo = existentes.length === BIMESTRES.length && itens.every((item) =>
        typeof item === "number" || item?.completo === true
    );

    if (!completo) {
        return {
            media: null,
            mediaParcial: existentes.length ? arredondarMeioPonto(existentes.reduce((a, b) => a + b, 0) / existentes.length) : null,
            completo: false,
        };
    }

    return {
        media: arredondarMeioPonto(existentes.reduce((a, b) => a + b, 0) / BIMESTRES.length),
        mediaParcial: null,
        completo: true,
    };
}

export function statusFinal({ media, completo }) {
    if (media === null || media === undefined) return completo ? STATUS.SEM_NOTAS : STATUS.EM_ANDAMENTO;
    if (!completo) return STATUS.EM_ANDAMENTO;
    if (media >= 6) return STATUS.APROVADO;
    if (media === 5.5) return STATUS.APROVADO_APROXIMACAO;
    return STATUS.EXAME;
}

export function calcularBoletimAluno(avaliacoes, notasMap, extrasMap = {}, mediasAnteriores = {}) {
    const medias = mediasPorBimestre(avaliacoes, notasMap, extrasMap);
    for (const bimestre of BIMESTRES) {
        const historica = mediasAnteriores?.[bimestre];
        if (historica === undefined || historica === null || historica === "") continue;
        medias[bimestre] = {
            ...medias[bimestre],
            media: arredondarMeioPonto(Number(historica)),
            mediaSemExtras: Number(historica),
            completo: true,
            importada: true,
            estruturaValida: true,
        };
    }
    const anual = mediaAnual(medias);
    const temAlgumaMedia = Object.values(medias).some((item) => item.media !== null);
    return {
        medias,
        mediaAnual: anual.media,
        mediaAnualParcial: anual.mediaParcial,
        completo: anual.completo,
        status: temAlgumaMedia ? statusFinal(anual) : STATUS.SEM_NOTAS,
    };
}
