// src/utils/constants.js
// Valores fixos usados em todo o app.

export const BIMESTRES = [1, 2, 3, 4];

export const NOME_BIMESTRE = {
    1: "1º Bimestre",
    2: "2º Bimestre",
    3: "3º Bimestre",
    4: "4º Bimestre",
};

export const NOTA_MAXIMA_PADRAO = 10;

// Como a média do bimestre é calculada:
// - ponderada: cada avaliação é convertida para a escala 0–10 e entra com seu peso
// - soma: as notas das avaliações são somadas (ex.: Prova 6,0 + Trabalho 4,0 = 10,0)
export const MODOS_CALCULO = {
    PONDERADA: "ponderada",
    SOMA: "soma",
};

// Regra padrão de aprovação (cada turma pode ter a sua)
export const REGRA_PADRAO = {
    mediaAprovacao: 6.0,
    mediaRecuperacao: 4.0,
    modoCalculo: MODOS_CALCULO.PONDERADA,
};

export const STATUS = {
    APROVADO: "Aprovado",
    RECUPERACAO: "Recuperação",
    REPROVADO: "Reprovado",
    EM_ANDAMENTO: "Em andamento",
    SEM_NOTAS: "Sem notas",
};

// Nomes das coleções no Firestore
export const COLECOES = {
    TURMAS: "turmas",
    ALUNOS: "alunos",
    AVALIACOES: "avaliacoes",
    NOTAS: "notas",
};