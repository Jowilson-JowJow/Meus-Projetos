import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { criarAvaliacao, listarAvaliacoesDaTurma } from "../../controllers/AvaliacaoController";
import { listarAlunosDaTurma } from "../../controllers/AlunoController";
import { listarNotasDaTurma } from "../../controllers/NotaController";
import { TIPOS_AVALIACAO, NOME_BIMESTRE } from "../../utils/constants";
import Botao from "../components/Botao";
import CampoTexto from "../components/CampoTexto";
import SeletorBimestre from "../components/SeletorBimestre";
import { Cartao, Mensagem, Pagina, Titulo } from "../components/Layout";

const OPCOES = [
    { valor: TIPOS_AVALIACAO.NORMAL, titulo: "Normal", descricao: "Conta para a média e pode ser substituída." },
    { valor: TIPOS_AVALIACAO.PROTEGIDA, titulo: "Protegida", descricao: "Conta para a média e não pode ser substituída." },
    { valor: TIPOS_AVALIACAO.RECUPERACAO, titulo: "Recuperação", descricao: "Substitui a menor nota elegível somente se for maior." },
];

export default function AvaliacoesScreen({ route, navigation, usuario }) {
    const { turma } = route.params;
    const [bimestre, setBimestre] = useState(1);
    const [tipo, setTipo] = useState(null);
    const [nome, setNome] = useState("");
    const [avaliacoes, setAvaliacoes] = useState([]);
    const [notas, setNotas] = useState([]);
    const [alunos, setAlunos] = useState([]);
    const [mensagem, setMensagem] = useState("");
    const [erro, setErro] = useState(false);
    const [carregando, setCarregando] = useState(false);

    const carregar = useCallback(async () => {
        try {
            const [listaAvaliacoes, listaNotas, listaAlunos] = await Promise.all([
                listarAvaliacoesDaTurma(turma.id, usuario.uid),
                listarNotasDaTurma(turma.id, usuario.uid),
                listarAlunosDaTurma(turma.id, usuario.uid),
            ]);
            setAvaliacoes(listaAvaliacoes);
            setNotas(listaNotas);
            setAlunos(listaAlunos);
        } catch (e) {
            setErro(true);
            setMensagem(e.message || "Não foi possível carregar as avaliações.");
        }
    }, [turma.id, usuario.uid]);

    useFocusEffect(useCallback(() => { carregar(); }, [carregar]));

    const doBimestre = avaliacoes
        .filter((avaliacao) => Number(avaliacao.bimestre) === bimestre)
        .sort((a, b) => (a.tipo === TIPOS_AVALIACAO.RECUPERACAO) - (b.tipo === TIPOS_AVALIACAO.RECUPERACAO));
    const regulares = doBimestre.filter((item) => item.tipo !== TIPOS_AVALIACAO.RECUPERACAO).length;
    const idsAlunosAtivos = new Set(alunos.filter((aluno) => aluno.status === "ativo").map((aluno) => aluno.id));

    async function salvar() {
        setCarregando(true);
        setMensagem("");
        setErro(false);
        try {
            await criarAvaliacao({ turmaId: turma.id, bimestre, tipo, nome }, usuario.uid);
            setNome("");
            setMensagem("Avaliação criada para toda a turma.");
            await carregar();
        } catch (e) {
            setErro(true);
            setMensagem(e.message || "Não foi possível criar a avaliação.");
        } finally {
            setCarregando(false);
        }
    }

    return (
        <Pagina>
            <Titulo subtitulo={`${turma.nome} • ${turma.disciplina}`}>Avaliações</Titulo>
            <SeletorBimestre valor={bimestre} onChange={setBimestre} />
            <Cartao>
                <Text style={{ color: "#17302C", fontSize: 17, fontWeight: "700", marginBottom: 12 }}>Nova avaliação • {NOME_BIMESTRE[bimestre]}</Text>
                <CampoTexto label="Nome" value={nome} onChangeText={setNome} placeholder="Ex.: Prova 1" />
                <Text style={{ color: "#24423D", fontWeight: "600", marginBottom: 8 }}>Tipo da avaliação para a turma</Text>
                <View style={{ gap: 8, marginBottom: 12 }}>
                    {OPCOES.map((opcao) => {
                        const selecionada = tipo === opcao.valor;
                        return (
                            <Pressable
                                key={opcao.valor}
                                onPress={() => setTipo(opcao.valor)}
                                accessibilityRole="radio"
                                accessibilityState={{ checked: selecionada }}
                                style={{ padding: 11, borderRadius: 10, borderWidth: 1, borderColor: selecionada ? "#0F766E" : "#D3DEDA", backgroundColor: selecionada ? "#E6F4F1" : "#FFFFFF" }}
                            >
                                <Text style={{ color: "#17302C", fontWeight: "700" }}>{opcao.titulo}</Text>
                                <Text style={{ color: "#5F716C", fontSize: 12, marginTop: 3 }}>{opcao.descricao}</Text>
                            </Pressable>
                        );
                    })}
                </View>
                <Text style={{ color: "#5F716C", fontSize: 13, marginBottom: 10 }}>
                    Avaliações regulares: {regulares}/3 (são necessárias 2 ou 3 para fechar a média).
                </Text>
                <Mensagem erro={erro}>{mensagem}</Mensagem>
                <Botao titulo="Criar avaliação" onPress={salvar} carregando={carregando} disabled={!tipo} />
            </Cartao>

            <Text style={{ color: "#17302C", fontSize: 18, fontWeight: "700", marginBottom: 9 }}>
                {NOME_BIMESTRE[bimestre]} • {doBimestre.length}
            </Text>
            {doBimestre.length > 0 && (
                <Botao titulo="Lançar notas do bimestre em grade" secundario onPress={() => navigation.navigate("LancarNotasBimestre", { turma, bimestre })} />
            )}
            {doBimestre.length === 0 ? (
                <Text style={{ color: "#5F716C" }}>Ainda não há avaliações neste bimestre.</Text>
            ) : doBimestre.map((avaliacao) => {
                const tipoLabel = OPCOES.find((item) => item.valor === (avaliacao.tipo || TIPOS_AVALIACAO.NORMAL))?.titulo || "Normal";
                return (
                    <Cartao key={avaliacao.id} style={{ paddingVertical: 12 }}>
                        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                            <View style={{ flex: 1 }}>
                                <Text style={{ color: "#17302C", fontSize: 16, fontWeight: "700" }}>{avaliacao.nome}</Text>
                                <Text style={{ color: "#5F716C", marginTop: 4 }}>{tipoLabel} • escala 0 a 10</Text>
                                <Text style={{ color: "#0F766E", fontSize: 12, marginTop: 4 }}>
                                    {notas.filter((nota) => nota.avaliacaoId === avaliacao.id && idsAlunosAtivos.has(nota.alunoId)).length} nota(s) lançada(s) de {idsAlunosAtivos.size}
                                </Text>
                            </View>
                            <Botao compacto titulo="Lançar notas" onPress={() => navigation.navigate("LancarNotas", { turma, avaliacao })} />
                        </View>
                    </Cartao>
                );
            })}
        </Pagina>
    );
}
