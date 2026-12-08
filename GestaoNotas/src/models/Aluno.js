// src/models/Aluno.js
import { textoObrigatorio, normalizarNome } from "../utils/validators";

export default class Aluno {
    constructor({
        id = null,
        professorId = null,
        turmaId = null,
        nome = "",
        matricula = "",
        numeroChamada = null,
    } = {}) {
        this.id = id;
        this.professorId = professorId;
        this.turmaId = turmaId;
        this.nome = normalizarNome(nome);
        this.matricula = String(matricula ?? "").trim();
        this.numeroChamada =
            numeroChamada == null || numeroChamada === "" ? null : Number(numeroChamada);
    }

    validar() {
        const erros = [];
        if (!textoObrigatorio(this.nome, 2)) erros.push("Informe o nome do aluno (mínimo 2 caracteres).");
        if (!this.turmaId) erros.push("O aluno precisa estar vinculado a uma turma.");
        if (
            this.numeroChamada !== null &&
            (!Number.isInteger(this.numeroChamada) || this.numeroChamada < 1)
        )
            erros.push("O número de chamada deve ser um inteiro positivo.");
        return erros;
    }

    toFirestore() {
        return {
            professorId: this.professorId,
            turmaId: this.turmaId,
            nome: this.nome,
            matricula: this.matricula,
            numeroChamada: this.numeroChamada,
        };
    }

    static fromFirestore(id, data) {
        return new Aluno({ id, ...data });
    }

    // Ordena por número de chamada (quem não tem vai para o fim) e depois por nome
    static ordenar(lista) {
        return [...lista].sort((a, b) => {
            const na = a.numeroChamada ?? Infinity;
            const nb = b.numeroChamada ?? Infinity;
            if (na !== nb) return na < nb ? -1 : 1;
            return a.nome.localeCompare(b.nome, "pt-BR");
        });
    }
}