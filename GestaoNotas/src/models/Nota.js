// src/models/Nota.js
import { BIMESTRES } from "../utils/constants";
import { notaDentroDoLimite } from "../utils/validators";

export default class Nota {
    constructor({
        id = null,
        professorId = null,
        turmaId = null,
        alunoId = null,
        avaliacaoId = null,
        bimestre = 1,
        valor = null,
    } = {}) {
        this.professorId = professorId;
        this.turmaId = turmaId;
        this.alunoId = alunoId;
        this.avaliacaoId = avaliacaoId;
        this.bimestre = Number(bimestre);
        this.valor = valor;
        // O id é sempre o mesmo para o mesmo aluno + avaliação:
        // assim, lançar ou editar uma nota é sempre "gravar no mesmo documento".
        this.id = id ?? Nota.gerarId(turmaId, alunoId, avaliacaoId);
    }

    static gerarId(turmaId, alunoId, avaliacaoId) {
        return `${turmaId}_${alunoId}_${avaliacaoId}`;
    }

    // valorMaximo vem da Avaliação correspondente
    validar(valorMaximo) {
        const erros = [];
        if (!this.turmaId || !this.alunoId || !this.avaliacaoId)
            erros.push("A nota precisa de turma, aluno e avaliação.");
        if (!BIMESTRES.includes(this.bimestre)) erros.push("Bimestre inválido.");
        if (!notaDentroDoLimite(this.valor, valorMaximo))
            erros.push(`A nota deve estar entre 0 e ${valorMaximo}.`);
        return erros;
    }

    toFirestore() {
        return {
            professorId: this.professorId,
            turmaId: this.turmaId,
            alunoId: this.alunoId,
            avaliacaoId: this.avaliacaoId,
            bimestre: this.bimestre,
            valor: this.valor,
        };
    }

    static fromFirestore(id, data) {
        return new Nota({ id, ...data });
    }
}