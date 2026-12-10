import { STATUS_ALUNO, BIMESTRES } from "../utils/constants";
import { textoObrigatorio, normalizarNome } from "../utils/validators";

export default class Aluno {
    constructor({
        id = null,
        professorId = null,
        turmaId = null,
        nome = "",
        matricula = "",
        numeroChamada = null,
        status = STATUS_ALUNO.ATIVO,
        dataEntrada = null,
        dataSaida = null,
        dataMovimentacao = null,
        mediasAnteriores = {},
        origem = "matricula",
        turmaAnteriorId = null,
    } = {}) {
        this.id = id;
        this.professorId = professorId;
        this.turmaId = turmaId;
        this.nome = normalizarNome(nome);
        this.matricula = String(matricula ?? "").trim();
        this.numeroChamada = numeroChamada == null || numeroChamada === "" ? null : Number(numeroChamada);
        this.status = Object.values(STATUS_ALUNO).includes(status) ? status : STATUS_ALUNO.ATIVO;
        this.dataEntrada = dataEntrada;
        this.dataSaida = dataSaida;
        this.dataMovimentacao = dataMovimentacao;
        this.mediasAnteriores = Aluno.normalizarMediasAnteriores(mediasAnteriores);
        this.origem = origem;
        this.turmaAnteriorId = turmaAnteriorId;
    }

    static normalizarMediasAnteriores(medias = {}) {
        return Object.fromEntries(
            BIMESTRES
                .filter((bimestre) => medias?.[bimestre] !== undefined && medias?.[bimestre] !== null && medias?.[bimestre] !== "")
                .map((bimestre) => [bimestre, Number(medias[bimestre])])
        );
    }

    validar() {
        const erros = [];
        if (!textoObrigatorio(this.nome, 2)) erros.push("Informe o nome do aluno (mínimo 2 caracteres).");
        if (!this.turmaId) erros.push("O aluno precisa estar vinculado a uma turma.");
        if (!Object.values(STATUS_ALUNO).includes(this.status)) erros.push("Situação do aluno inválida.");
        if (this.numeroChamada !== null && (!Number.isInteger(this.numeroChamada) || this.numeroChamada < 1))
            erros.push("O número de chamada deve ser um inteiro positivo.");
        for (const [bimestre, media] of Object.entries(this.mediasAnteriores)) {
            if (!BIMESTRES.includes(Number(bimestre)) || !Number.isFinite(media) || media < 0 || media > 10)
                erros.push("As médias anteriores devem estar entre 0 e 10 e vinculadas a um bimestre válido.");
        }
        return erros;
    }

    toFirestore() {
        return {
            professorId: this.professorId,
            turmaId: this.turmaId,
            nome: this.nome,
            matricula: this.matricula,
            numeroChamada: this.numeroChamada,
            status: this.status,
            dataEntrada: this.dataEntrada,
            dataSaida: this.dataSaida,
            dataMovimentacao: this.dataMovimentacao,
            mediasAnteriores: this.mediasAnteriores,
            origem: this.origem,
            turmaAnteriorId: this.turmaAnteriorId,
        };
    }

    static fromFirestore(id, data) {
        return new Aluno({ id, ...data });
    }

    static ordenar(lista) {
        return [...lista].sort((a, b) => {
            const na = a.numeroChamada ?? Infinity;
            const nb = b.numeroChamada ?? Infinity;
            if (na !== nb) return na < nb ? -1 : 1;
            return a.nome.localeCompare(b.nome, "pt-BR");
        });
    }
}
