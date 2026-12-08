// src/utils/validators.js
// Funções simples de validação, sem acesso a banco e sem tela.

export function emailValido(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email ?? "").trim());
}

export function senhaValida(senha) {
    return typeof senha === "string" && senha.length >= 6;
}

export function textoObrigatorio(valor, minimo = 1) {
    return String(valor ?? "").trim().length >= minimo;
}

// "  maria   da  silva " -> "maria da silva"
export function normalizarNome(nome) {
    return String(nome ?? "").trim().replace(/\s+/g, " ");
}

// Converte "8,5" ou "8.5" (ou o número 8.5) em número. Texto inválido, vazio ou negativo -> null.
export function parseNumero(texto) {
    if (typeof texto === "number") return Number.isFinite(texto) ? texto : null;
    const limpo = String(texto ?? "").trim().replace(",", ".");
    if (!/^\d+(\.\d+)?$/.test(limpo)) return null;
    return Number(limpo);
}

export function notaDentroDoLimite(valor, maximo) {
    return typeof valor === "number" && valor >= 0 && valor <= maximo;
}