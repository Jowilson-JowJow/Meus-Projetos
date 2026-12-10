import { useCallback, useRef, useState } from "react";
import { ActivityIndicator, Keyboard, Text } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { listarAlunosDaTurma } from "../../controllers/AlunoController";
import { listarNotasDaTurma, salvarNotasDaAvaliacao } from "../../controllers/NotaController";
import { TIPOS_AVALIACAO, NOME_BIMESTRE, STATUS_ALUNO } from "../../utils/constants";
import Botao from "../components/Botao";
import LinhaAlunoNota from "../components/LinhaAlunoNota";
import { Cartao, Mensagem, Pagina, Titulo } from "../components/Layout";

export default function LancarNotasScreen({ route, navigation, usuario }) {
    const { turma, avaliacao } = route.params;
    const [alunos, setAlunos] = useState([]);
    const [valores, setValores] = useState({});
    const [carregando, setCarregando] = useState(true);
    const [salvando, setSalvando] = useState(false);
    const [mensagem, setMensagem] = useState("");
    const [erro, setErro] = useState(false);
    const refs = useRef({});
    const editaveis = alunos.filter((aluno) => aluno.status === STATUS_ALUNO.ATIVO);

    function focarProximaNota(alunoId) {
        const indice = editaveis.findIndex((aluno) => aluno.id === alunoId);
        const proximo = editaveis[indice + 1];
        if (proximo) refs.current[proximo.id]?.focus();
        else Keyboard.dismiss();
    }

    const carregar = useCallback(async () => {
        setCarregando(true);
        setErro(false);
        try {
            const [listaAlunos, notas] = await Promise.all([
                listarAlunosDaTurma(turma.id, usuario.uid),
                listarNotasDaTurma(turma.id, usuario.uid),
            ]);
            const notaAtual = Object.fromEntries(
                notas
                    .filter((nota) => nota.avaliacaoId === avaliacao.id)
                    .map((nota) => [nota.alunoId, String(nota.valor)])
            );
            setAlunos(listaAlunos);
            setValores(notaAtual);
        } catch (e) {
            setErro(true);
            setMensagem(e.message || "Não foi possível carregar os dados.");
        } finally {
            setCarregando(false);
        }
    }, [avaliacao.id, turma.id, usuario.uid]);

    useFocusEffect(useCallback(() => { carregar(); }, [carregar]));

    async function salvar() {
        setSalvando(true);
        setErro(false);
        setMensagem("");
        try {
            const total = await salvarNotasDaAvaliacao(avaliacao, valores, alunos, usuario.uid);
            setMensagem(`${total} nota(s) salva(s).`);
            navigation.goBack();
        } catch (e) {
            setErro(true);
            setMensagem(e.message || "Não foi possível salvar as notas.");
        } finally {
            setSalvando(false);
        }
    }

    const tipoLabel = avaliacao.tipo === TIPOS_AVALIACAO.RECUPERACAO
        ? "Recuperação"
        : avaliacao.tipo === TIPOS_AVALIACAO.PROTEGIDA ? "Protegida" : "Normal";

    return (
        <Pagina>
            <Titulo subtitulo={`${turma.nome} • ${NOME_BIMESTRE[avaliacao.bimestre]} • ${tipoLabel}`}>
                {avaliacao.nome}
            </Titulo>
            {avaliacao.tipo === TIPOS_AVALIACAO.PROTEGIDA && (
                <Mensagem>Esta avaliação foi definida como protegida para toda a turma e não será substituída pela recuperação.</Mensagem>
            )}
            {avaliacao.tipo === TIPOS_AVALIACAO.RECUPERACAO && (
                <Mensagem>A recuperação substituirá, para cada aluno, a menor nota elegível somente se a nota da recuperação for maior.</Mensagem>
            )}
            <Mensagem>A nota aceita vírgula ou ponto decimal, por exemplo 4,6 ou 4.6. Use Próximo no teclado para avançar ao próximo aluno.</Mensagem>
            <Mensagem erro={erro}>{mensagem}</Mensagem>
            {carregando ? (
                <ActivityIndicator style={{ marginTop: 28 }} size="large" color="#0F766E" />
            ) : alunos.length === 0 ? (
                <Text style={{ color: "#5F716C" }}>Cadastre ou importe alunos para lançar notas.</Text>
            ) : (
                <>
                    <Cartao style={{ paddingVertical: 4, paddingHorizontal: 12 }}>
                        {alunos.map((aluno) => (
                            <LinhaAlunoNota
                                key={aluno.id}
                                aluno={aluno}
                                valor={valores[aluno.id] ?? ""}
                                onChangeText={(texto) => setValores((anteriores) => ({ ...anteriores, [aluno.id]: texto }))}
                                inputRef={(ref) => { refs.current[aluno.id] = ref; }}
                                onSubmitEditing={() => focarProximaNota(aluno.id)}
                                returnKeyType={editaveis[editaveis.length - 1]?.id === aluno.id ? "done" : "next"}
                                somenteLeitura={aluno.status !== STATUS_ALUNO.ATIVO}
                            />
                        ))}
                    </Cartao>
                    <Botao titulo="Salvar notas" onPress={salvar} carregando={salvando} />
                </>
            )}
        </Pagina>
    );
}
