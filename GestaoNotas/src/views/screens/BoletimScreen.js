import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Pressable, Text, TextInput, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { exportarRelatorioDaTurma, gerarBoletimDaTurma } from "../../controllers/BoletimController";
import { salvarPontosExtras } from "../../controllers/NotaController";
import { BIMESTRES, NOME_BIMESTRE, STATUS_ALUNO } from "../../utils/constants";
import Botao from "../components/Botao";
import { Cartao, Mensagem, Pagina, Titulo } from "../components/Layout";

const tituloStatus = (status) => status || "Em andamento";
const decimalBr = (valor) => Number(valor).toLocaleString("pt-BR", { maximumFractionDigits: 2 });
const dataBr = (valor) => {
    if (!valor) return "Data não informada";
    const data = typeof valor?.toDate === "function" ? valor.toDate() : new Date(valor);
    return Number.isNaN(data.getTime()) ? "Data não informada" : data.toLocaleDateString("pt-BR", { timeZone: "UTC" });
};

export default function BoletimScreen({ route, usuario }) {
    const { turma } = route.params;
    const [relatorio, setRelatorio] = useState(null);
    const [bimestre, setBimestre] = useState(null);
    const [extrasRascunho, setExtrasRascunho] = useState({});
    const [carregando, setCarregando] = useState(true);
    const [exportando, setExportando] = useState(false);
    const [erro, setErro] = useState("");
    const [mensagem, setMensagem] = useState("");

    const carregar = useCallback(async () => {
        setCarregando(true);
        setErro("");
        try {
            const dados = await gerarBoletimDaTurma(turma.id, usuario.uid);
            setRelatorio(dados);
            if (bimestre !== null) {
                setExtrasRascunho(Object.fromEntries(dados.alunos.map((aluno) => [
                    aluno.id,
                    String(aluno.medias?.[bimestre]?.pontosExtras ?? 0),
                ])));
            }
        } catch (e) {
            setErro(e.message || "Não foi possível calcular o boletim.");
        } finally {
            setCarregando(false);
        }
    }, [bimestre, turma.id, usuario.uid]);

    useFocusEffect(useCallback(() => { carregar(); }, [carregar]));

    async function salvarExtras() {
        if (bimestre === null || !relatorio) return;
        setCarregando(true);
        setMensagem("");
        setErro("");
        try {
            for (const aluno of relatorio.alunos) {
                if (aluno.historico) continue;
                if (aluno.situacaoMatricula !== STATUS_ALUNO.ATIVO) continue;
                const texto = extrasRascunho[aluno.id] ?? "0";
                await salvarPontosExtras(turma.id, aluno.id, bimestre, usuario.uid, texto);
            }
            setMensagem("Pontos extras salvos para os alunos ativos da turma.");
            await carregar();
        } catch (e) {
            setErro(e.message || "Não foi possível salvar os pontos extras.");
        } finally {
            setCarregando(false);
        }
    }

    async function exportar() {
        if (!relatorio) return;
        setExportando(true);
        setErro("");
        setMensagem("");
        try {
            await exportarRelatorioDaTurma(relatorio, bimestre);
            setMensagem("Planilha pronta para compartilhar.");
        } catch (e) {
            setErro(e.message || "Não foi possível exportar o relatório.");
        } finally {
            setExportando(false);
        }
    }

    const avaliacaoDoBimestre = relatorio?.avaliacoes?.filter((item) => Number(item.bimestre) === Number(bimestre)) ?? [];

    return (
        <Pagina>
            <Titulo subtitulo={`${turma.nome} • ${turma.disciplina} • ${turma.anoLetivo}`}>
                Boletim e relatórios
            </Titulo>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
                <Pressable onPress={() => setBimestre(null)} style={modoStyle(bimestre === null)}>
                    <Text style={modoTextoStyle(bimestre === null)}>Ano</Text>
                </Pressable>
                {BIMESTRES.map((item) => (
                    <Pressable key={item} onPress={() => setBimestre(item)} style={modoStyle(bimestre === item)}>
                        <Text style={modoTextoStyle(bimestre === item)}>{item}º bim.</Text>
                    </Pressable>
                ))}
            </View>

            <Mensagem erro>{erro}</Mensagem>
            <Mensagem>{mensagem}</Mensagem>

            {bimestre === null && (
                <Text style={{ color: "#5F716C", fontSize: 12, lineHeight: 18, marginBottom: 10 }}>
                    Histórico de avaliações anteriores reúne notas preservadas de outra turma. As médias anteriores aparecem nas colunas dos bimestres.
                </Text>
            )}

            {bimestre !== null && (
                <Cartao>
                    <Text style={{ color: "#17302C", fontWeight: "700", fontSize: 16, marginBottom: 5 }}>Pontos extras • {NOME_BIMESTRE[bimestre]}</Text>
                    <Text style={{ color: "#5F716C", lineHeight: 19, marginBottom: 12 }}>O valor será somado depois da média aritmética. A média bimestral fica limitada a 10 e é arredondada para 0,5.</Text>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                        <Text style={{ color: "#46615B", flex: 1 }}>Informe um valor por aluno na lista abaixo.</Text>
                        <Botao compacto titulo="Salvar pontos" onPress={salvarExtras} carregando={carregando} />
                    </View>
                </Cartao>
            )}

            <Botao titulo={bimestre === null ? "Exportar relatório anual" : `Exportar ${NOME_BIMESTRE[bimestre]}`} secundario onPress={exportar} carregando={exportando} />

            {carregando && !relatorio ? (
                <ActivityIndicator style={{ marginTop: 28 }} size="large" color="#0F766E" />
            ) : !relatorio || relatorio.alunos.length === 0 ? (
                <Text style={{ color: "#5F716C", marginTop: 18 }}>Não há alunos cadastrados para gerar o boletim.</Text>
            ) : (
                relatorio.alunos.map((aluno) => {
                    const media = bimestre === null ? null : aluno.medias?.[bimestre];
                    const exams = avaliacaoDoBimestre.map((avaliacao) => ({
                        avaliacao,
                        nota: aluno.notasMap?.[avaliacao.id],
                    }));
                    const notasConsideradas = media?.notasConsideradas ?? [];
                    const notaSubstituida = notasConsideradas.find((nota) => nota.substituidaPorRecuperacao);
                    const recuperacao = exams.find(({ avaliacao }) => avaliacao.tipo === "recuperacao");
                    return (
                        <Cartao key={aluno.id} style={{ marginTop: 12 }}>
                            <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}>
                                <Text style={{ flex: 1, color: "#17302C", fontSize: 16, fontWeight: "700" }}>
                                    {aluno.numeroChamada ?? "—"}. {aluno.nome}
                                </Text>
                                {bimestre === null && <Text style={{ color: "#0F766E", fontWeight: "800" }}>{tituloStatus(aluno.status)}</Text>}
                            </View>
                            {aluno.situacaoMatricula && aluno.situacaoMatricula !== STATUS_ALUNO.ATIVO && (
                                <Text style={{ color: "#8B5A00", fontSize: 12, marginTop: 4, textTransform: "capitalize" }}>
                                    {aluno.situacaoMatricula}
                                </Text>
                            )}
                            {(aluno.dataMovimentacao || aluno.dataSaida) && (
                                <Pressable
                                    onPress={() => Alert.alert("Movimentação do aluno", `${aluno.situacaoMatricula === STATUS_ALUNO.ATIVO ? "Última movimentação" : aluno.situacaoMatricula}: ${dataBr(aluno.dataMovimentacao ?? aluno.dataSaida)}${aluno.turmaDestinoNome ? `\nTurma de destino: ${aluno.turmaDestinoNome}` : ""}`)}
                                    accessibilityRole="button"
                                    accessibilityLabel={`Ver data da movimentação de ${aluno.nome}`}
                                    style={{ alignSelf: "flex-start", paddingVertical: 4 }}
                                >
                                    <Text style={{ color: "#0F766E", fontWeight: "700", fontSize: 12 }}>ⓘ Data da movimentação</Text>
                                </Pressable>
                            )}
                            {bimestre === null ? (
                                <>
                                    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
                                        {BIMESTRES.map((item) => (
                                            <View key={item} style={{ minWidth: 58, padding: 8, borderRadius: 9, backgroundColor: "#F0F5F3", alignItems: "center" }}>
                                                <Text style={{ color: "#5F716C", fontSize: 11 }}>{item}º bim.</Text>
                                                <Text style={{ color: "#17302C", fontSize: 16, fontWeight: "700", marginTop: 3 }}>{aluno.medias?.[item]?.media ?? "—"}</Text>
                                            </View>
                                        ))}
                                        <View style={{ minWidth: 75, padding: 8, borderRadius: 9, backgroundColor: "#E6F4F1", alignItems: "center" }}>
                                            <Text style={{ color: "#0F766E", fontSize: 11 }}>Anual</Text>
                                            <Text style={{ color: "#0F766E", fontSize: 16, fontWeight: "800", marginTop: 3 }}>{aluno.mediaAnual ?? "—"}</Text>
                                        </View>
                                    </View>
                                    {aluno.mediaAnual != null && BIMESTRES.every((item) => aluno.medias?.[item]?.media != null) ? (
                                        <Text style={{ color: "#5F716C", fontSize: 12, lineHeight: 18, marginTop: 9 }}>
                                            Média anual: ({BIMESTRES.map((item) => decimalBr(aluno.medias[item].media)).join(" + ")}) ÷ 4 = {decimalBr(BIMESTRES.reduce((soma, item) => soma + Number(aluno.medias[item].media), 0) / 4)}; arredondada para 0,5 → {aluno.mediaAnual}.
                                        </Text>
                                    ) : (
                                        <Text style={{ color: "#5F716C", fontSize: 12, marginTop: 9 }}>A média anual é fechada quando os quatro bimestres estiverem completos.</Text>
                                    )}
                                    {!aluno.historico && aluno.historicoNotas?.length > 0 && (
                                        <Text style={{ color: "#71827E", fontSize: 12, marginTop: 10 }}>
                                            Histórico de avaliações: {aluno.historicoNotas.map((nota) => `${nota.bimestre}º bim. ${nota.avaliacao}: ${nota.valor}`).join(" • ")}
                                        </Text>
                                    )}
                                </>
                            ) : (
                                <>
                                    {exams.map(({ avaliacao, nota }) => (
                                        <View key={avaliacao.id} style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 9 }}>
                                            <Text style={{ color: "#5F716C", flex: 1 }}>{avaliacao.nome}{avaliacao.tipo === "protegida" ? " • protegida" : avaliacao.tipo === "recuperacao" ? " • recuperação" : ""}</Text>
                                            <Text style={{ color: "#17302C", fontWeight: "700" }}>{nota ?? "—"}</Text>
                                        </View>
                                    ))}
                                    {!aluno.historico && aluno.historicoNotas?.filter((nota) => Number(nota.bimestre) === Number(bimestre)).map((nota, indice) => (
                                        <View key={`hist-${nota.avaliacaoId}-${indice}`} style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 9 }}>
                                            <Text style={{ color: "#71827E", flex: 1 }}>Histórico • {nota.avaliacao}</Text>
                                            <Text style={{ color: "#71827E", fontWeight: "700" }}>{nota.valor}</Text>
                                        </View>
                                    ))}
                                    {media?.recuperacaoAplicada && notaSubstituida && recuperacao && (
                                        <Text style={{ color: "#0F766E", fontSize: 12, lineHeight: 18, marginTop: 8 }}>
                                            Recuperação {recuperacao.nota} substituiu {notaSubstituida.nome}: {notaSubstituida.valorOriginal} → {notaSubstituida.valor}.
                                        </Text>
                                    )}
                                    <View style={{ height: 1, backgroundColor: "#E5ECE9", marginVertical: 11 }} />
                                    {notasConsideradas.length > 0 && (
                                        <Text style={{ color: "#5F716C", fontSize: 12, lineHeight: 18, marginBottom: 8 }}>
                                            Consideradas na média: {notasConsideradas.map((nota) => `${nota.nome} ${decimalBr(nota.valor)}`).join(" + ")} ÷ {notasConsideradas.length} = {decimalBr(media.mediaSemExtras)}.
                                        </Text>
                                    )}
                                    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                                        <View>
                                            <Text style={{ color: "#5F716C", fontSize: 12 }}>
                                                {media?.pontosExtras ? `+ ${decimalBr(media.pontosExtras)} ponto(s) extra(s)` : "Sem pontos extras"}
                                                {media?.mediaSemExtras != null ? ` • antes do arredondamento: ${decimalBr(Math.min(10, media.mediaSemExtras + media.pontosExtras))}` : ""}
                                            </Text>
                                            <Text style={{ color: "#0F766E", fontWeight: "800", fontSize: 18, marginTop: 3 }}>
                                                {media?.completo ? "Média (arredondada para 0,5)" : "Média parcial"}: {media?.media ?? "—"}
                                            </Text>
                                        </View>
                                        <View style={{ width: 105 }}>
                                            <Text style={{ color: "#46615B", fontSize: 12, marginBottom: 4 }}>Pontos extras</Text>
                                            <TextInput
                                                value={extrasRascunho[aluno.id] ?? String(media?.pontosExtras ?? 0)}
                                                onChangeText={(texto) => setExtrasRascunho((atuais) => ({ ...atuais, [aluno.id]: texto }))}
                                                keyboardType="decimal-pad"
                                                editable={!aluno.historico && aluno.situacaoMatricula === STATUS_ALUNO.ATIVO}
                                                accessibilityLabel={`Pontos extras de ${aluno.nome}`}
                                                style={{ height: 40, borderWidth: 1, borderColor: "#C8D6D2", borderRadius: 9, paddingHorizontal: 9, color: "#17302C", backgroundColor: !aluno.historico && aluno.situacaoMatricula === STATUS_ALUNO.ATIVO ? "#FFFFFF" : "#EEF2F1" }}
                                            />
                                        </View>
                                    </View>
                                </>
                            )}
                        </Cartao>
                    );
                })
            )}
        </Pagina>
    );
}

function modoStyle(ativo) {
    return { paddingHorizontal: 12, paddingVertical: 9, borderRadius: 10, backgroundColor: ativo ? "#0F766E" : "#EAF0EE" };
}

function modoTextoStyle(ativo) {
    return { color: ativo ? "#FFFFFF" : "#3F5651", fontWeight: "700", fontSize: 13 };
}
