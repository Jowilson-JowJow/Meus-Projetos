import { BIMESTRES, NOTA_MAXIMA_PADRAO, TIPOS_AVALIACAO } from "../utils/constants";
import { textoObrigatorio, normalizarNome } from "../utils/validators";

export default class Avaliacao {
    constructor({
        id = null,
        professorId = null,
        turmaId = null,
        bimestre = 1,
        nome = "",
        tipo = TIPOS_AVALIACAO.NORMAL,
        valorMaximo = NOTA_MAXIMA_PADRAO,
    } = {}) {
        this.id = id;
        this.professorId = professorId;
        this.turmaId = turmaId;
        this.bimestre = Number(bimestre);
        this.nome = normalizarNome(nome);
        this.tipo = Object.values(TIPOS_AVALIACAO).includes(tipo) ? tipo : TIPOS_AVALIACAO.NORMAL;
        this.valorMaximo = Number(valorMaximo);
    }

    validar() {
        const erros = [];
        if (!textoObrigatorio(this.nome, 2)) erros.push("Informe o nome da avaliação (ex.: Prova 1).");
        if (!this.turmaId) erros.push("A avaliação precisa estar vinculada a uma turma.");
        if (!BIMESTRES.includes(this.bimestre)) erros.push("Bimestre inválido (use 1, 2, 3 ou 4).");
        if (this.valorMaximo !== NOTA_MAXIMA_PADRAO)
            erros.push("As avaliações devem usar a escala de 0 a 10.");
        if (!Object.values(TIPOS_AVALIACAO).includes(this.tipo)) erros.push("Tipo de avaliação inválido.");
        return erros;
    }

    toFirestore() {
        return {
            professorId: this.professorId,
            turmaId: this.turmaId,
            bimestre: this.bimestre,
            nome: this.nome,
            tipo: this.tipo,
            valorMaximo: NOTA_MAXIMA_PADRAO,
        };
    }

    static fromFirestore(id, data) {
        return new Avaliacao({ id, ...data });
    }
}
