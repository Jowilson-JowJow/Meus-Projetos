// src/models/Turma.js
import { REGRA_PADRAO, MODOS_CALCULO } from "../utils/constants";
import { textoObrigatorio, normalizarNome } from "../utils/validators";

export default class Turma {
    constructor({
        id = null,
        professorId = null,
        nome = "",
        disciplina = "",
        anoLetivo = new Date().getFullYear(),
        mediaAprovacao = REGRA_PADRAO.mediaAprovacao,
        mediaRecuperacao = REGRA_PADRAO.mediaRecuperacao,
        modoCalculo = REGRA_PADRAO.modoCalculo,
    } = {}) {
        this.id = id;
        this.professorId = professorId;
        this.nome = normalizarNome(nome);
        this.disciplina = normalizarNome(disciplina);
        this.anoLetivo = Number(anoLetivo);
        this.mediaAprovacao = Number(mediaAprovacao);
        this.mediaRecuperacao = Number(mediaRecuperacao);
        this.modoCalculo = modoCalculo;
    }

    // Retorna a lista de erros (vazia = válida)
    validar() {
        const erros = [];
        if (!textoObrigatorio(this.nome, 2)) erros.push("Informe o nome da turma (mínimo 2 caracteres).");
        if (!Number.isInteger(this.anoLetivo) || this.anoLetivo < 2000 || this.anoLetivo > 2100)
            erros.push("Ano letivo inválido.");
        if (!(this.mediaAprovacao > 0 && this.mediaAprovacao <= 10))
            erros.push("A média de aprovação deve estar entre 0 e 10.");
        if (!(this.mediaRecuperacao >= 0 && this.mediaRecuperacao < this.mediaAprovacao))
            erros.push("A média de recuperação deve ser menor que a de aprovação.");
        if (!Object.values(MODOS_CALCULO).includes(this.modoCalculo))
            erros.push("Modo de cálculo inválido.");
        return erros;
    }

    // Regra usada pelo cálculo de médias
    get regra() {
        return {
            mediaAprovacao: this.mediaAprovacao,
            mediaRecuperacao: this.mediaRecuperacao,
            modoCalculo: this.modoCalculo,
        };
    }

    // Objeto que será gravado no Firestore (sem o id, que é o nome do documento)
    toFirestore() {
        return {
            professorId: this.professorId,
            nome: this.nome,
            disciplina: this.disciplina,
            anoLetivo: this.anoLetivo,
            mediaAprovacao: this.mediaAprovacao,
            mediaRecuperacao: this.mediaRecuperacao,
            modoCalculo: this.modoCalculo,
        };
    }

    static fromFirestore(id, data) {
        return new Turma({ id, ...data });
    }
}