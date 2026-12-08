import * as authService from "../services/authService";
import { emailValido, senhaValida, textoObrigatorio } from "../utils/validators";

export function observarSessao(callback) {
    return authService.observarUsuario(callback);
}

export function usuarioAtual() {
    return authService.usuarioAtual();
}

export async function entrar(email, senha) {
    if (!emailValido(email)) throw new Error("Informe um e-mail válido.");
    if (!senhaValida(senha)) throw new Error("A senha deve ter pelo menos 6 caracteres.");
    return authService.entrar(email, senha);
}

export async function cadastrar(nome, email, senha) {
    if (!textoObrigatorio(nome, 2)) throw new Error("Informe seu nome.");
    if (!emailValido(email)) throw new Error("Informe um e-mail válido.");
    if (!senhaValida(senha)) throw new Error("A senha deve ter pelo menos 6 caracteres.");
    return authService.cadastrar(nome.trim(), email.trim(), senha);
}

export function sair() {
    return authService.sair();
}

export function recuperarSenha(email) {
    if (!emailValido(email)) throw new Error("Informe um e-mail válido.");
    return authService.recuperarSenha(email.trim());
}
