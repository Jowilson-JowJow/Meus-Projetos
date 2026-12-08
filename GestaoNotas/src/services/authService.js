// src/services/authService.js
// Comunicação com o Firebase Authentication. Sem regras de negócio e sem tela.

import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    updateProfile,
    sendPasswordResetEmail,
} from "firebase/auth";
import { auth } from "../config/firebaseConfig";

export async function cadastrar(nome, email, senha) {
    const credencial = await createUserWithEmailAndPassword(auth, email.trim(), senha);
    if (nome) await updateProfile(credencial.user, { displayName: nome });
    return credencial.user;
}

export async function entrar(email, senha) {
    const credencial = await signInWithEmailAndPassword(auth, email.trim(), senha);
    return credencial.user;
}

export function sair() {
    return signOut(auth);
}

// Avisa sempre que o login mudar. Retorna a função para parar de "ouvir".
export function observarUsuario(callback) {
    return onAuthStateChanged(auth, callback);
}

export function usuarioAtual() {
    return auth.currentUser;
}

export function recuperarSenha(email) {
    return sendPasswordResetEmail(auth, email.trim());
}