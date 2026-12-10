import { useCallback, useMemo, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Keyboard, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import { listarAlunosDaTurma } from "../../controllers/AlunoController";
import { listarAvaliacoesDaTurma } from "../../controllers/AvaliacaoController";
import { listarNotasDaTurma, salvarNotasDoBimestre } from "../../controllers/NotaController";
import { NOME_BIMESTRE, STATUS_ALUNO, TIPOS_AVALIACAO } from "../../utils/constants";
import Botao from "../components/Botao";
import { Cartao, Mensagem, Titulo } from "../components/Layout";

export default function LancarNotasBimestreScreen({ route, navigation, usuario }) {
    const { turma, bimestre } = route.params;
    const [alunos, setAlunos] = useState([]);
    const [avaliacoes, setAvaliacoes] = useState([]);
    const [valores, setValores] = useState({});
    const [carregando, setCarregando] = useState(true);
    const [salvando, setSalvando] = useState(false);
    const [mensagem, setMensagem] = useState("");
    const [erro, setErro] = useState(false);
    const refs = useRef({});
    const listaRef = useRef(null);
    const proximoCampoPendente = useRef(null);

    const ordemDosCampos = useMemo(() => alunos
        .filter((aluno) => aluno.status === STATUS_ALUNO.ATIVO)
        .flatMap((aluno) => avaliacoes.map((avaliacao) => `${aluno.id}:${avaliacao.id}`)), [alunos, avaliacoes]);

    const carregar = useCallback(async () => {
        setCarregando(true);
        setErro(false);
        try {
            const [listaAlunos, todasAvaliacoes, notas] = await Promise.all([
                listarAlunosDaTurma(turma.id, usuario.uid),
                listarAvaliacoesDaTurma(turma.id, usuario.uid),
                listarNotasDaTurma(turma.id, usuario.uid),
            ]);
            const doBimestre = todasAvaliacoes
                .filter((avaliacao) => Number(avaliacao.bimestre) === Number(bimestre))
                .sort((a, b) => (a.tipo === TIPOS_AVALIACAO.RECUPERACAO) - (b.tipo === TIPOS_AVALIACAO.RECUPERACAO));
            const iniciais = {};
            for (const nota of notas) {
                if (!doBimestre.some((avaliacao) => avaliacao.id === nota.avaliacaoId)) continue;
                iniciais[nota.alunoId] ??= {};
                iniciais[nota.alunoId][nota.avaliacaoId] = String(nota.valor);
            }
            setAlunos(listaAlunos);
            setAvaliacoes(doBimestre);
            setValores(iniciais);
        } catch (e) {
            setErro(true);
            setMensagem(e.message || "Não foi possível carregar as notas.");
        } finally {
            setCarregando(false);
        }
    }, [bimestre, turma.id, usuario.uid]);

    useFocusEffect(useCallback(() => { carregar(); }, [carregar]));

    function focarProximo(aluno, avaliacao) {
        const chaveAtual = `${aluno.id}:${avaliacao.id}`;
        const indice = ordemDosCampos.indexOf(chaveAtual);
        const proximaChave = ordemDosCampos[indice + 1];
        if (!proximaChave) {
            Keyboard.dismiss();
            return;
        }
        if (refs.current[proximaChave]) {
            refs.current[proximaChave].focus();
            return;
        }
        proximoCampoPendente.current = proximaChave;
        const proximoAlunoId = proximaChave.split(":")[0];
        const indiceAluno = alunos.findIndex((aluno) => aluno.id === proximoAlunoId);
        if (indiceAluno >= 0) {
            listaRef.current?.scrollToIndex({ index: indiceAluno, animated: true, viewPosition: 0.35 });
            setTimeout(() => {
                if (proximoCampoPendente.current === proximaChave) {
                    refs.current[proximaChave]?.focus();
                    proximoCampoPendente.current = null;
                }
            }, 350);
        }
    }

    async function salvar() {
        setSalvando(true);
        setErro(false);
        setMensagem("");
        try {
            await salvarNotasDoBimestre(avaliacoes, valores, alunos, usuario.uid);
            navigation.goBack();
        } catch (e) {
            setErro(true);
            setMensagem(e.message || "Não foi possível salvar as notas.");
        } finally {
            setSalvando(false);
        }
    }

    const ativos = alunos.filter((aluno) => aluno.status === STATUS_ALUNO.ATIVO).length;
    const cabecalho = (
        <View>
            <Titulo subtitulo={`${turma.nome} • ${NOME_BIMESTRE[bimestre]}`}>
                Lançamento em grade
            </Titulo>
            <Mensagem erro={erro}>{mensagem}</Mensagem>
            <Text style={{ color: "#5F716C", lineHeight: 20, marginBottom: 12 }}>
                Toque em qualquer nota para editar. O botão Próximo avança para o campo seguinte; vírgula e ponto são aceitos.
            </Text>
            {avaliacoes.length > 0 && <Botao titulo="Salvar notas do bimestre" onPress={salvar} carregando={salvando} />}
            <Text style={{ color: "#17302C", fontWeight: "700", marginBottom: 8 }}>
                {avaliacoes.length} avaliação(ões) • {ativos} aluno(s) ativo(s)
            </Text>
        </View>
    );

    if (carregando) {
        return (
            <SafeAreaView style={{ flex: 1, backgroundColor: "#F4F8F6" }} edges={["top", "right", "bottom", "left"]}>
                <ActivityIndicator style={{ marginTop: 28 }} size="large" color="#0F766E" />
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: "#F4F8F6" }} edges={["top", "right", "bottom", "left"]}>
            <FlatList
                ref={listaRef}
                data={alunos}
                keyExtractor={(aluno) => aluno.id}
                contentContainerStyle={{ padding: 18, paddingBottom: 34 }}
                keyboardShouldPersistTaps="handled"
                onScrollToIndexFailed={({ index, averageItemLength }) => {
                    listaRef.current?.scrollToOffset({ offset: averageItemLength * index, animated: true });
                    const chave = proximoCampoPendente.current;
                    if (chave) setTimeout(() => {
                        refs.current[chave]?.focus();
                        proximoCampoPendente.current = null;
                    }, 350);
                }}
                ListHeaderComponent={cabecalho}
                ListFooterComponent={avaliacoes.length > 0 ? <Botao titulo="Salvar notas do bimestre" onPress={salvar} carregando={salvando} /> : null}
                ListEmptyComponent={<Text style={{ color: "#5F716C" }}>Cadastre ou importe alunos para lançar notas.</Text>}
                renderItem={({ item: aluno }) => (
                    <Cartao style={{ padding: 12, marginBottom: 9 }}>
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 9 }}>
                            <Text style={{ color: "#0F766E", fontWeight: "800" }}>{aluno.numeroChamada ?? "—"}.</Text>
                            <Text style={{ flex: 1, color: "#17302C", fontWeight: "700" }}>{aluno.nome}</Text>
                            {aluno.status !== STATUS_ALUNO.ATIVO && <Text style={{ color: "#8B5A00", fontSize: 12 }}>{aluno.status}</Text>}
                        </View>
                        {avaliacoes.length === 0 ? (
                            <Text style={{ color: "#5F716C" }}>Cadastre avaliações para este bimestre.</Text>
                        ) : (
                            <ScrollView horizontal showsHorizontalScrollIndicator keyboardShouldPersistTaps="handled">
                                <View style={{ flexDirection: "row", gap: 8 }}>
                                    {avaliacoes.map((avaliacao, indice) => {
                                        const chave = `${aluno.id}:${avaliacao.id}`;
                                        return (
                                            <View key={avaliacao.id} style={{ width: 104 }}>
                                                <Text numberOfLines={1} style={{ color: "#5F716C", fontSize: 12, marginBottom: 4 }}>
                                                    {avaliacao.nome}{avaliacao.tipo === TIPOS_AVALIACAO.PROTEGIDA ? " • Prot." : avaliacao.tipo === TIPOS_AVALIACAO.RECUPERACAO ? " • Rec." : ""}
                                                </Text>
                                                <TextInput
                                                    ref={(ref) => { refs.current[chave] = ref; }}
                                                    accessibilityLabel={`${avaliacao.nome}, nota de ${aluno.nome}`}
                                                    value={valores[aluno.id]?.[avaliacao.id] ?? ""}
                                                    onChangeText={(texto) => setValores((anteriores) => ({
                                                        ...anteriores,
                                                        [aluno.id]: { ...(anteriores[aluno.id] ?? {}), [avaliacao.id]: texto },
                                                    }))}
                                                    editable={aluno.status === STATUS_ALUNO.ATIVO}
                                                    keyboardType="decimal-pad"
                                                    returnKeyType={indice === avaliacoes.length - 1 && ordemDosCampos[ordemDosCampos.length - 1] === chave ? "done" : "next"}
                                                    blurOnSubmit={false}
                                                    onSubmitEditing={() => focarProximo(aluno, avaliacao)}
                                                    placeholder="—"
                                                    maxLength={5}
                                                    style={{ height: 42, borderWidth: 1, borderColor: "#C8D6D2", backgroundColor: aluno.status === STATUS_ALUNO.ATIVO ? "#FFFFFF" : "#EEF2F1", borderRadius: 9, textAlign: "center", color: "#17302C", fontSize: 16 }}
                                                />
                                            </View>
                                        );
                                    })}
                                </View>
                            </ScrollView>
                        )}
                    </Cartao>
                )}
            />
        </SafeAreaView>
    );
}
