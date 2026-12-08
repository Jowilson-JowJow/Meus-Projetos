// src/services/excelService.js
// Escolha e leitura de planilhas (.xlsx, .xls, .csv) com a lista de alunos.
// Sem Firebase e sem tela: só transforma o arquivo em uma lista de alunos validada.

import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as XLSX from "xlsx";
import { normalizarNome } from "../utils/validators";

const EXTENSOES_ACEITAS = ["xlsx", "xls", "csv"];
const LIMITE_ALUNOS = 500;
const TAMANHO_MAXIMO_BYTES = 5 * 1024 * 1024; // 5 MB
const LINHAS_PARA_PROCURAR_TITULO = 10;

// Títulos de coluna reconhecidos (já sem acento, em minúsculas)
const TITULOS_NOME = [
    "nome", "aluno", "aluna", "estudante", "nome do aluno", "nome da aluna",
    "nome completo", "nome do estudante", "nome aluno",
];
const TITULOS_MATRICULA = [
    "matricula", "n matricula", "numero de matricula", "ra", "registro",
    "registro do aluno", "codigo",
];
const TITULOS_CHAMADA = [
    "n", "no", "num", "numero", "n chamada", "no chamada", "numero de chamada",
    "n de chamada", "chamada", "ordem", "seq",
];

// "Matrícula" -> "matricula" | "Nº" -> "no" | "N°" -> "n"
function normalizarTitulo(valor) {
    let texto = String(valor ?? "").toLowerCase();
    try {
        texto = texto.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
    } catch (e) {
        // se o aparelho não suportar normalize, segue sem remover acentos
    }
    return texto.replace(/[^a-z0-9]+/g, " ").trim();
}

function celulaVazia(valor) {
    return String(valor ?? "").trim() === "";
}

function nomeDaColuna(indice) {
    return XLSX.utils.encode_col(indice); // 0 -> "A"
}

// -------------------------------------------------------------------------
// 1) Escolher o arquivo no celular
// -------------------------------------------------------------------------
// Retorna { uri, name, size, mimeType } ou null se o professor cancelar.
export async function escolherArquivo() {
    const resultado = await DocumentPicker.getDocumentAsync({
        type: "*/*", // alguns celulares não identificam .xlsx corretamente; validamos pela extensão
        copyToCacheDirectory: true,
        multiple: false,
    });
    if (resultado.canceled) return null;
    return resultado.assets[0];
}

// -------------------------------------------------------------------------
// 2) Ler o arquivo e devolver a lista de alunos
// -------------------------------------------------------------------------
export async function lerAlunosDoArquivo(arquivo) {
    const extensao = String(arquivo?.name ?? "").split(".").pop().toLowerCase();
    if (!EXTENSOES_ACEITAS.includes(extensao)) {
        throw new Error("Formato não suportado. Use um arquivo .xlsx, .xls ou .csv.");
    }
    if (arquivo.size && arquivo.size > TAMANHO_MAXIMO_BYTES) {
        throw new Error("Arquivo muito grande (máximo 5 MB).");
    }

    let planilha;
    if (extensao === "csv") {
        let texto = await FileSystem.readAsStringAsync(arquivo.uri, {
            encoding: FileSystem.EncodingType.UTF8,
        });
        if (texto.includes("\uFFFD")) {
            throw new Error(
                'O CSV não está em UTF-8 e os acentos ficariam errados. No Excel, use "Salvar como" → "CSV UTF-8", ou envie o arquivo em .xlsx.'
            );
        }
        texto = texto.replace(/^\uFEFF/, ""); // remove o marcador (BOM) que o Excel coloca no início
        planilha = XLSX.read(texto, { type: "string", FS: detectarSeparador(texto) });
    } else {
        const base64 = await FileSystem.readAsStringAsync(arquivo.uri, {
            encoding: FileSystem.EncodingType.Base64,
        });
        planilha = XLSX.read(base64, { type: "base64" });
    }
    return extrairAlunosDaPlanilha(planilha);
}

// Excel em português salva CSV com ";" ; outros programas usam "," ou tabulação
function detectarSeparador(texto) {
    const primeiraLinha = texto.split(/\r?\n/).find((l) => l.trim() !== "") ?? "";
    const contagem = {
        ";": (primeiraLinha.match(/;/g) || []).length,
        ",": (primeiraLinha.match(/,/g) || []).length,
        "\t": (primeiraLinha.match(/\t/g) || []).length,
    };
    return Object.keys(contagem).sort((a, b) => contagem[b] - contagem[a])[0];
}

// -------------------------------------------------------------------------
// 3) Interpretar a planilha (funções "puras", fáceis de testar)
// -------------------------------------------------------------------------

// Pega a primeira aba que tenha conteúdo e devolve { matriz, linhaInicial }
function primeiraAbaComDados(planilha) {
    for (const nomeAba of planilha.SheetNames) {
        const aba = planilha.Sheets[nomeAba];
        if (!aba || !aba["!ref"]) continue;
        const matriz = XLSX.utils.sheet_to_json(aba, {
            header: 1, // cada linha vira uma lista de células
            defval: "", // célula vazia vira ""
            raw: false, // números vêm como aparecem na planilha (ex.: matrícula 20240001)
            blankrows: true, // mantém linhas vazias, para a numeração das linhas ficar correta
        });
        if (matriz.some((linha) => linha.some((c) => !celulaVazia(c)))) {
            const linhaInicial = XLSX.utils.decode_range(aba["!ref"]).s.r; // 0 se começa na linha 1
            return { matriz, linhaInicial };
        }
    }
    return { matriz: [], linhaInicial: 0 };
}

export function extrairAlunosDaPlanilha(planilha) {
    const { matriz, linhaInicial } = primeiraAbaComDados(planilha);
    return extrairAlunos(matriz, linhaInicial);
}

// matriz: lista de linhas, cada linha é uma lista de células.
// linhaInicial: número (começando em 0) da linha da planilha que corresponde a matriz[0].
export function extrairAlunos(matriz, linhaInicial = 0) {
    const resultado = {
        alunos: [], // { nome, matricula, numeroChamada, linha }
        avisos: [], // coisas que foram ajustadas ou ignoradas
        erros: [], // linhas com problema (não importadas)
        ignoradas: 0, // linhas totalmente vazias
        totalLinhas: matriz.length,
        colunas: null, // quais colunas foram usadas
    };

    if (matriz.length === 0) {
        resultado.erros.push("A planilha está vazia.");
        return resultado;
    }

    // --- Descobrir as colunas ---
    let colNome = -1;
    let colMatricula = -1;
    let colChamada = -1;
    let primeiraLinhaDeDados = 0;

    const limite = Math.min(LINHAS_PARA_PROCURAR_TITULO, matriz.length);
    for (let i = 0; i < limite; i++) {
        const titulos = matriz[i].map(normalizarTitulo);
        const idxNome = titulos.findIndex((t) => TITULOS_NOME.includes(t));
        if (idxNome >= 0) {
            colNome = idxNome;
            colMatricula = titulos.findIndex((t) => TITULOS_MATRICULA.includes(t));
            colChamada = titulos.findIndex((t) => TITULOS_CHAMADA.includes(t));
            primeiraLinhaDeDados = i + 1;
            break;
        }
    }

    if (colNome < 0) {
        // Sem títulos: decide pelo formato da primeira linha preenchida
        const primeira = matriz.find((l) => l.some((c) => !celulaVazia(c))) ?? [];
        primeiraLinhaDeDados = matriz.indexOf(primeira);
        const c0 = String(primeira[0] ?? "").trim();
        const c1 = String(primeira[1] ?? "").trim();
        if (/^\d+$/.test(c0) && c1 !== "" && !/^\d+$/.test(c1)) {
            colChamada = 0; colNome = 1; colMatricula = primeira.length > 2 ? 2 : -1;
        } else {
            colNome = 0; colMatricula = primeira.length > 1 ? 1 : -1; colChamada = primeira.length > 2 ? 2 : -1;
        }
        resultado.avisos.push(
            "Não encontrei títulos de coluna (como Nome, Matrícula, Nº). Usei a coluna " +
            nomeDaColuna(colNome) + " como nome do aluno."
        );
    }

    resultado.colunas = {
        nome: nomeDaColuna(colNome),
        matricula: colMatricula >= 0 ? nomeDaColuna(colMatricula) : null,
        numeroChamada: colChamada >= 0 ? nomeDaColuna(colChamada) : null,
    };

    // --- Ler cada linha de dados ---
    const jaVistos = new Set();

    for (let i = primeiraLinhaDeDados; i < matriz.length; i++) {
        const linha = matriz[i];
        const numeroDaLinha = linhaInicial + i + 1; // como aparece no Excel
        const prefixo = `Linha ${numeroDaLinha}: `;

        if (linha.every(celulaVazia)) {
            resultado.ignoradas++;
            continue;
        }

        const nome = normalizarNome(linha[colNome]);
        if (nome === "") {
            resultado.erros.push(prefixo + "nome em branco.");
            continue;
        }
        if (nome.length < 2 || /^\d+$/.test(nome)) {
            resultado.erros.push(prefixo + `"${nome}" não parece um nome válido.`);
            continue;
        }

        const chave = normalizarTitulo(nome); // ignora maiúsculas e acentos ao comparar
        if (jaVistos.has(chave)) {
            resultado.avisos.push(prefixo + `"${nome}" aparece repetido; mantive só a primeira.`);
            continue;
        }
        jaVistos.add(chave);

        const matricula = colMatricula >= 0 ? String(linha[colMatricula] ?? "").trim() : "";

        let numeroChamada = null;
        if (colChamada >= 0 && !celulaVazia(linha[colChamada])) {
            const texto = String(linha[colChamada]).trim();
            if (/^\d+$/.test(texto) && Number(texto) > 0) {
                numeroChamada = Number(texto);
            } else {
                resultado.avisos.push(prefixo + `número de chamada "${texto}" inválido; ignorei.`);
            }
        }

        resultado.alunos.push({ nome, matricula, numeroChamada, linha: numeroDaLinha });
    }

    if (resultado.alunos.length > LIMITE_ALUNOS) {
        throw new Error(`A planilha tem ${resultado.alunos.length} alunos; o limite é ${LIMITE_ALUNOS} por turma.`);
    }
    if (resultado.alunos.length === 0) {
        resultado.erros.push("Nenhum aluno válido encontrado na planilha.");
    }
    return resultado;
}