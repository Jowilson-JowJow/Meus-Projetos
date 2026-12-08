// src/models/CalculoMedias.js
// Regras de negócio: média bimestral, média anual e situação do aluno.
// São funções "puras": recebem dados, devolvem resultado, não acessam banco nem tela.
//
// Convenções:
// - "notasMap" é um objeto { [avaliacaoId]: valorDaNota }. Avaliação sem nota lançada fica de fora.
// - A nota 0 é uma nota válida (diferente de "não lançada").
// - As médias bimestrais são arredondadas em 1 casa; a média anual é calculada sobre elas.

import { BIMESTRES, MODOS_CALCULO, REGRA_PADRAO, STATUS } from "../utils/constants";

export function arredondar(valor, casas = 1) {
    if (valor === null || valor === undefined) return null;
    const fator = 10 ** casas;
    return Math.round((valor + Number.EPSILON) * fator) / fator;
}

function temNota(notasMap, avaliacaoId) {
    const v = notasMap[avaliacaoId];
    return typeof v === "number" && Number.isFinite(v);
}

// Média de UM bimestre. Retorna null se o aluno não tem nenhuma nota nele.
export function mediaBimestral(avaliacoesDoBimestre, notasMap, modo = MODOS_CALCULO.PONDERADA) {
    const lancadas = avaliacoesDoBimestre.filter((av) => temNota(notasMap, av.id));
    if (lancadas.length === 0) return null;

    if (modo === MODOS_CALCULO.SOMA) {
        const total = lancadas.reduce((acc, av) => acc + notasMap[av.id], 0);
        return arredondar(Math.min(total, 10));
    }

    // Ponderada: converte cada nota para a escala 0–10 e aplica o peso
    let soma = 0;
    let pesos = 0;
    for (const av of lancadas) {
        soma += (notasMap[av.id] / av.valorMaximo) * 10 * av.peso;
        pesos += av.peso;
    }
    return arredondar(soma / pesos);
}

// Médias dos 4 bimestres: { 1: 7.3, 2: null, 3: null, 4: null }
export function mediasPorBimestre(avaliacoes, notasMap, modo) {
    const resultado = {};
    for (const b of BIMESTRES) {
        const doBimestre = avaliacoes.filter((av) => av.bimestre === b);
        resultado[b] = mediaBimestral(doBimestre, notasMap, modo);
    }
    return resultado;
}

// Média anual = média das médias bimestrais existentes.
// "completo" só é true quando os 4 bimestres têm média.
export function mediaAnual(medias) {
    const valores = BIMESTRES.map((b) => medias[b]).filter((m) => m !== null && m !== undefined);
    if (valores.length === 0) return { media: null, completo: false };
    const media = arredondar(valores.reduce((a, b) => a + b, 0) / valores.length);
    return { media, completo: valores.length === BIMESTRES.length };
}

export function statusFinal({ media, completo }, regra = REGRA_PADRAO) {
    if (media === null) return STATUS.SEM_NOTAS;
    if (!completo) return STATUS.EM_ANDAMENTO;
    if (media >= regra.mediaAprovacao) return STATUS.APROVADO;
    if (media >= regra.mediaRecuperacao) return STATUS.RECUPERACAO;
    return STATUS.REPROVADO;
}

// Boletim de UM aluno
export function calcularBoletimAluno(avaliacoes, notasMap, regra = REGRA_PADRAO) {
    const medias = mediasPorBimestre(avaliacoes, notasMap, regra.modoCalculo);
    const anual = mediaAnual(medias);
    return {
        medias,
        mediaAnual: anual.media,
        completo: anual.completo,
        status: statusFinal(anual, regra),
    };
}