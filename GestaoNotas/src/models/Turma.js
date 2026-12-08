import { textoObrigatorio, normalizarNome } from "../utils/validators";

export default class Turma {
    constructor({
        id = null,
        professorId = null,
        nome = "",
        disciplina = "",
        anoLetivo = new Date().getFullYear(),
        serie = "",
    } = {}) {
        this.id = id;
        this.professorId = professorId;
        this.nome = normalizarNome(nome);
        this.disciplina = normalizarNome(disciplina);
        this.anoLetivo = Number(anoLetivo);
        this.serie = normalizarNome(serie);
    }

    validar() {
        const erros = [];
        if (!textoObrigatorio(this.nome, 2)) erros.push("Informe o nome da turma (mínimo 2 caracteres).");
        if (!textoObrigatorio(this.disciplina, 2)) erros.push("Informe a disciplina.");
        if (!Number.isInteger(this.anoLetivo) || this.anoLetivo < 2000 || this.anoLetivo > 2100)
            erros.push("Ano letivo inválido.");
        return erros;
    }

    toFirestore() {
        return {
            professorId: this.professorId,
            nome: this.nome,
            disciplina: this.disciplina,
            anoLetivo: this.anoLetivo,
            serie: this.serie,
        };
    }

    static fromFirestore(id, data) {
        return new Turma({ id, ...data });
    }
}
