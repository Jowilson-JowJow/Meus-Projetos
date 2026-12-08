// src/models/Avaliacao.js
import { BIMESTRES, NOTA_MAXIMA_PADRAO } from "../utils/constants";
import { textoObrigatorio, normalizarNome } from "../utils/validators";

export default class Avaliacao {
    constructor({
        id = null,
        professorId = null,
        turmaId = null,
        bimestre = 1,
        nome = "",
        valorMaximo = NOTA_MAXIMA_PADRAO,
        peso = 1,
    } = {}) {
        this.id = id;
        this.professorId = professorId;
        this.turmaId = turmaId;
        this.bimestre = Number(bimestre);
        this.nome = normalizarNome(nome);
        this.valorMaximo = Number(valorMaximo);
        this.peso = Number(peso);
    }

    validar() {
        const erros = [];
        if (!textoObrigatorio(this.nome, 2)) erros.push("Informe o nome da avaliação (ex.: Prova 1).");
        if (!this.turmaId) erros.push("A avaliação precisa estar vinculada a uma turma.");
        if (!BIMESTRES.includes(this.bimestre)) erros.push("Bimestre inválido (use 1, 2, 3 ou 4).");
        if (!(this.valorMaximo > 0 && this.valorMaximo <= 10))
            erros.push("O valor máximo deve ser maior que 0 e no máximo 10.");
        if (!(this.peso > 0)) erros.push("O peso deve ser maior que 0.");
        return erros;
    }

    toFirestore() {
        return {
            professorId: this.professorId,
            turmaId: this.turmaId,
            bimestre: this.bimestre,
            nome: this.nome,
            valorMaximo: this.valorMaximo,
            peso: this.peso,
        };
    }

    static fromFirestore(id, data) {
        return new Avaliacao({ id, ...data });
    }
}