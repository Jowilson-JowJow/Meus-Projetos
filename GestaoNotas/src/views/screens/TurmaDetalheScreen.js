import { useCallback, useState } from "react";
import { Alert, Pressable, Text, TextInput, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { escolherArquivoDeAlunos, lerImportacaoDeAlunos, salvarAlunosImportados, listarAlunosDaTurma, alterarSituacaoAluno, atualizarNomeAluno, cadastrarAlunoTransferido, remanejarAluno } from "../../controllers/AlunoController";
import { listarTurmasDoProfessor } from "../../controllers/TurmaController";
import { STATUS_ALUNO } from "../../utils/constants";
import Botao from "../components/Botao";
import CampoTexto from "../components/CampoTexto";
import { Cartao, Mensagem, Pagina, Separador, Titulo } from "../components/Layout";

const MESES = ["1º bimestre", "2º bimestre", "3º bimestre", "4º bimestre"];
const SITUACOES_IMPORTADAS = [STATUS_ALUNO.ATIVO, STATUS_ALUNO.TRANSFERIDO, STATUS_ALUNO.REMANEJADO, STATUS_ALUNO.INATIVO];

function formatarDataMovimentacao(valor) {
    if (!valor) return "Data não informada";
    const data = typeof valor?.toDate === "function" ? valor.toDate() : new Date(valor);
    return Number.isNaN(data.getTime()) ? "Data não informada" : data.toLocaleDateString("pt-BR", { timeZone: "UTC" });
}

export default function TurmaDetalheScreen({ route, navigation, usuario }) {
    const { turma } = route.params;
    const [alunos, setAlunos] = useState([]);
    const [turmasProfessor, setTurmasProfessor] = useState([]);
    const [alunoRemanejamento, setAlunoRemanejamento] = useState(null);
    const [previsualizacao, setPrevisualizacao] = useState(null);
    const [mostrarCadastro, setMostrarCadastro] = useState(false);
    const [nome, setNome] = useState("");
    const [matricula, setMatricula] = useState("");
    const [medias, setMedias] = useState(["", "", "", ""]);
    const [alunoEditandoId, setAlunoEditandoId] = useState(null);
    const [nomeEditado, setNomeEditado] = useState("");
    const [matriculaEditada, setMatriculaEditada] = useState("");
    const [mensagem, setMensagem] = useState("");
    const [erro, setErro] = useState(false);
    const [carregando, setCarregando] = useState(false);

    const carregarAlunos = useCallback(async () => {
        try {
            const [listaAlunos, listaTurmas] = await Promise.all([
                listarAlunosDaTurma(turma.id, usuario.uid),
                listarTurmasDoProfessor(usuario.uid),
            ]);
            setAlunos(listaAlunos);
            setTurmasProfessor(listaTurmas);
        } catch (e) {
            setErro(true);
            setMensagem(e.message || "Não foi possível carregar os alunos.");
        }
    }, [turma.id, usuario.uid]);

    useFocusEffect(useCallback(() => { carregarAlunos(); }, [carregarAlunos]));

    async function lerPlanilha() {
        setCarregando(true);
        setMensagem("");
        setErro(false);
        try {
            const arquivo = await escolherArquivoDeAlunos();
            if (!arquivo) return;
            const resultado = await lerImportacaoDeAlunos(arquivo);
            setPrevisualizacao({ ...resultado, nomeArquivo: arquivo.name });
            setMensagem(`A planilha encontrou ${resultado.alunos.length} aluno(s). Revise a lista antes de salvar.`);
        } catch (e) {
            setErro(true);
            setMensagem(e.message || "Não foi possível ler a planilha.");
        } finally {
            setCarregando(false);
        }
    }

    async function salvarImportacao() {
        setCarregando(true);
        setMensagem("");
        try {
            const total = await salvarAlunosImportados(previsualizacao.alunos, turma.id, usuario.uid);
            setPrevisualizacao(null);
            setMensagem(`${total} aluno(s) importado(s) para a turma.`);
            await carregarAlunos();
        } catch (e) {
            setErro(true);
            setMensagem(e.message || "Não foi possível salvar os alunos.");
        } finally {
            setCarregando(false);
        }
    }

    function atualizarAlunoNaPrevia(indice, campo, valor) {
        setPrevisualizacao((atual) => ({
            ...atual,
            alunos: atual.alunos.map((aluno, i) => i === indice ? { ...aluno, [campo]: valor } : aluno),
        }));
    }

    async function salvarTransferido() {
        setCarregando(true);
        setMensagem("");
        try {
            const mediasAnteriores = Object.fromEntries(
                medias.map((valor, indice) => [indice + 1, valor.trim() === "" ? null : Number(valor.replace(",", "."))])
                    .filter(([, valor]) => valor !== null)
            );
            await cadastrarAlunoTransferido({ nome, matricula, mediasAnteriores }, turma.id, usuario.uid);
            setNome("");
            setMatricula("");
            setMedias(["", "", "", ""]);
            setMostrarCadastro(false);
            setMensagem("Aluno transferido cadastrado com as médias anteriores informadas.");
            await carregarAlunos();
        } catch (e) {
            setErro(true);
            setMensagem(e.message || "Não foi possível cadastrar o aluno.");
        } finally {
            setCarregando(false);
        }
    }

    async function marcarSaida(aluno) {
        setCarregando(true);
        setMensagem("");
        try {
            await alterarSituacaoAluno(aluno.id, STATUS_ALUNO.TRANSFERIDO, usuario.uid);
            setMensagem(`${aluno.nome} foi marcado como transferido; as notas existentes foram preservadas.`);
            await carregarAlunos();
        } catch (e) {
            setErro(true);
            setMensagem(e.message || "Não foi possível atualizar a situação.");
        } finally {
            setCarregando(false);
        }
    }

    async function reativarAluno(aluno) {
        setCarregando(true);
        setErro(false);
        setMensagem("");
        try {
            await alterarSituacaoAluno(aluno.id, STATUS_ALUNO.ATIVO, usuario.uid);
            setMensagem(`${aluno.nome} foi reativado.`);
            await carregarAlunos();
        } catch (e) {
            setErro(true);
            setMensagem(e.message || "Não foi possível reativar o aluno.");
        } finally {
            setCarregando(false);
        }
    }

    async function salvarNomeAluno(aluno) {
        setCarregando(true);
        setErro(false);
        setMensagem("");
        try {
            await atualizarNomeAluno(aluno.id, turma.id, nomeEditado, matriculaEditada, usuario.uid);
            setAlunoEditandoId(null);
            setMensagem("Dados do aluno atualizados.");
            await carregarAlunos();
        } catch (e) {
            setErro(true);
            setMensagem(e.message || "Não foi possível atualizar o aluno.");
        } finally {
            setCarregando(false);
        }
    }

    function mostrarDataMovimentacao(aluno) {
        const data = aluno.dataMovimentacao ?? aluno.dataSaida;
        const origem = aluno.turmaAnteriorId
            ? `\nTurma anterior: ${turmasProfessor.find((item) => item.id === aluno.turmaAnteriorId)?.nome ?? "não identificada"}`
            : "";
        Alert.alert("Movimentação do aluno", `${aluno.status === STATUS_ALUNO.ATIVO ? "Última movimentação" : aluno.status}: ${formatarDataMovimentacao(data)}${origem}`);
    }

    function voltarParaTurmaAnterior(aluno) {
        const turmaAnterior = turmasProfessor.find((item) => item.id === aluno.turmaAnteriorId);
        if (!turmaAnterior) return;
        Alert.alert(
            "Desfazer remanejamento",
            `Mover ${aluno.nome} de volta para ${turmaAnterior.nome}? As notas lançadas nesta turma serão preservadas no histórico.`,
            [
                { text: "Cancelar", style: "cancel" },
                { text: "Voltar", onPress: () => moverParaTurma(turmaAnterior, aluno) },
            ]
        );
    }

    async function moverParaTurma(turmaDestino, aluno = alunoRemanejamento) {
        if (!aluno) return;
        setCarregando(true);
        setMensagem("");
        setErro(false);
        try {
            await remanejarAluno(aluno.id, turma.id, turmaDestino.id, usuario.uid);
            setMensagem(`${aluno.nome} foi remanejado para ${turmaDestino.nome}; as notas e médias anteriores foram preservadas.`);
            setAlunoRemanejamento(null);
            await carregarAlunos();
        } catch (e) {
            setErro(true);
            setMensagem(e.message || "Não foi possível remanejar o aluno.");
        } finally {
            setCarregando(false);
        }
    }

    return (
        <Pagina>
            <Titulo subtitulo={`${turma.disciplina} • ${turma.anoLetivo}${turma.serie ? ` • ${turma.serie}` : ""}`}>
                {turma.nome}
            </Titulo>
            <View style={{ gap: 10, marginBottom: 16 }}>
                <Botao titulo="Avaliações e recuperação" onPress={() => navigation.navigate("Avaliacoes", { turma })} />
                <Botao titulo="Boletim, relatórios e pontos extras" secundario onPress={() => navigation.navigate("Boletim", { turma })} />
                <Botao titulo={mostrarCadastro ? "Fechar cadastro de transferido" : "Cadastrar aluno transferido"} secundario onPress={() => setMostrarCadastro((v) => !v)} />
                <Botao titulo="Importar lista do Excel" secundario onPress={lerPlanilha} carregando={carregando} />
            </View>
            <Text style={{ color: "#5F716C", fontSize: 12, marginTop: -8, marginBottom: 8 }}>No boletim, selecione o bimestre para lançar pontos extras.</Text>

            <Mensagem erro={erro}>{mensagem}</Mensagem>

            {mostrarCadastro && (
                <Cartao>
                    <Text style={{ color: "#17302C", fontSize: 18, fontWeight: "700", marginBottom: 12 }}>Aluno vindo de outra escola</Text>
                    <CampoTexto label="Nome" value={nome} onChangeText={setNome} placeholder="Nome completo" />
                    <CampoTexto label="Matrícula (opcional)" value={matricula} onChangeText={setMatricula} placeholder="Número de matrícula" />
                    <Text style={{ color: "#46615B", marginBottom: 8 }}>Médias anteriores, se disponíveis</Text>
                    {medias.map((valor, indice) => (
                        <CampoTexto
                            key={indice}
                            label={MESES[indice]}
                            value={valor}
                            onChangeText={(texto) => setMedias((atuais) => atuais.map((item, i) => i === indice ? texto : item))}
                            keyboardType="decimal-pad"
                            placeholder="0 a 10; deixe vazio se não houver"
                        />
                    ))}
                    <Mensagem erro={erro}>{erro ? mensagem : "Notas parciais do bimestre atual podem ser lançadas junto às avaliações."}</Mensagem>
                    <Botao titulo="Salvar aluno transferido" onPress={salvarTransferido} carregando={carregando} />
                </Cartao>
            )}

            {previsualizacao && (
                <Cartao>
                    <Text style={{ color: "#17302C", fontSize: 17, fontWeight: "700" }}>{previsualizacao.nomeArquivo}</Text>
                    <Text style={{ color: "#5F716C", marginTop: 5 }}>{previsualizacao.alunos.length} aluno(s) válido(s)</Text>
                    <Text style={{ color: "#5F716C", marginTop: 7, marginBottom: 4 }}>Revise e edite nome, chamada e situação antes de importar:</Text>
                    {previsualizacao.alunos.map((aluno, indice) => (
                        <View key={`${aluno.linha}-${indice}`} style={{ paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: "#E5ECE9" }}>
                            <Text style={{ color: "#5F716C", fontSize: 12, marginBottom: 5 }}>Linha {aluno.linha}</Text>
                            <TextInput
                                value={aluno.nome}
                                onChangeText={(texto) => atualizarAlunoNaPrevia(indice, "nome", texto)}
                                accessibilityLabel={`Nome do aluno na linha ${aluno.linha}`}
                                style={{ minHeight: 40, borderWidth: 1, borderColor: "#C8D6D2", borderRadius: 9, backgroundColor: "#FFFFFF", paddingHorizontal: 10, color: "#17302C" }}
                            />
                            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 }}>
                                <Text style={{ color: "#46615B", fontSize: 12 }}>Chamada</Text>
                                <TextInput
                                    value={String(aluno.numeroChamada ?? "")}
                                    onChangeText={(texto) => atualizarAlunoNaPrevia(indice, "numeroChamada", texto)}
                                    keyboardType="number-pad"
                                    accessibilityLabel={`Número de chamada na linha ${aluno.linha}`}
                                    style={{ width: 72, height: 38, borderWidth: 1, borderColor: "#C8D6D2", borderRadius: 9, backgroundColor: "#FFFFFF", paddingHorizontal: 8, color: "#17302C", textAlign: "center" }}
                                />
                                {aluno.dataSaida && <Text style={{ color: "#8B5A00", fontSize: 12 }}>Movimentação: {formatarDataMovimentacao(aluno.dataSaida)}</Text>}
                            </View>
                            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 7 }}>
                                {SITUACOES_IMPORTADAS.map((status) => {
                                    const selecionado = (aluno.status ?? STATUS_ALUNO.ATIVO) === status;
                                    return (
                                        <Pressable key={status} onPress={() => atualizarAlunoNaPrevia(indice, "status", status)} accessibilityRole="button" accessibilityState={{ selected: selecionado }} style={{ paddingHorizontal: 9, paddingVertical: 5, borderRadius: 9, backgroundColor: selecionado ? "#0F766E" : "#EAF0EE" }}>
                                            <Text style={{ color: selecionado ? "#FFFFFF" : "#3F5651", fontSize: 11, fontWeight: "700", textTransform: "capitalize" }}>{status}</Text>
                                        </Pressable>
                                    );
                                })}
                            </View>
                        </View>
                    ))}
                    {previsualizacao.avisos.map((aviso, indice) => <Text key={`aviso-${indice}`} style={{ color: "#8B5A00", marginTop: 4 }}>{aviso}</Text>)}
                    {previsualizacao.erros.map((item, indice) => <Text key={`erro-${indice}`} style={{ color: "#A12B2B", marginTop: 4 }}>{item}</Text>)}
                    <Separador />
                    <Botao titulo="Salvar alunos importados" onPress={salvarImportacao} carregando={carregando} />
                </Cartao>
            )}

            <Text style={{ color: "#17302C", fontSize: 19, fontWeight: "700", marginBottom: 10 }}>
                Alunos ({alunos.length})
            </Text>
            {alunos.length === 0 ? (
                <Text style={{ color: "#5F716C", lineHeight: 22 }}>Importe uma planilha ou cadastre um aluno transferido.</Text>
            ) : alunos.map((aluno) => (
                <Cartao key={aluno.id} style={{ paddingVertical: 11 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                        <Text style={{ width: 28, color: "#0F766E", fontWeight: "800", textAlign: "center" }}>{aluno.numeroChamada ?? "—"}</Text>
                        <View style={{ flex: 1 }}>
                            <Text style={{ color: "#17302C", fontWeight: "600" }}>{aluno.nome}</Text>
                            {aluno.status !== STATUS_ALUNO.ATIVO && <Text style={{ color: "#8B5A00", marginTop: 3, textTransform: "capitalize" }}>{aluno.status}</Text>}
                            {alunoEditandoId === aluno.id ? (
                                <View style={{ marginTop: 10 }}>
                                    <CampoTexto label="Nome" value={nomeEditado} onChangeText={setNomeEditado} />
                                    <CampoTexto label="Matrícula" value={matriculaEditada} onChangeText={setMatriculaEditada} />
                                    <View style={{ flexDirection: "row", gap: 12 }}>
                                        <Pressable onPress={() => salvarNomeAluno(aluno)} style={{ paddingVertical: 8 }}><Text style={{ color: "#0F766E", fontWeight: "700" }}>Salvar</Text></Pressable>
                                        <Pressable onPress={() => setAlunoEditandoId(null)} style={{ paddingVertical: 8 }}><Text style={{ color: "#6D7E7A" }}>Cancelar</Text></Pressable>
                                    </View>
                                </View>
                            ) : null}
                        </View>
                        {aluno.status === STATUS_ALUNO.ATIVO && (
                            <View style={{ flexDirection: "row", gap: 6 }}>
                                <Pressable onPress={() => { setAlunoEditandoId(aluno.id); setNomeEditado(aluno.nome); setMatriculaEditada(aluno.matricula ?? ""); }} accessibilityRole="button" accessibilityLabel={`Editar dados de ${aluno.nome}`} style={{ padding: 8 }}>
                                    <Text style={{ color: "#3F5651", fontWeight: "700", fontSize: 12 }}>Editar</Text>
                                </Pressable>
                                <Pressable onPress={() => setAlunoRemanejamento(aluno)} accessibilityRole="button" style={{ padding: 8 }}>
                                    <Text style={{ color: "#0F766E", fontWeight: "700", fontSize: 12 }}>Remanejar</Text>
                                </Pressable>
                                <Pressable onPress={() => marcarSaida(aluno)} accessibilityRole="button" style={{ padding: 8 }}>
                                    <Text style={{ color: "#9A3D32", fontWeight: "700", fontSize: 12 }}>Saiu</Text>
                                </Pressable>
                            </View>
                        )}
                        {aluno.status !== STATUS_ALUNO.ATIVO && (
                            <View style={{ flexDirection: "row", gap: 6 }}>
                                <Pressable onPress={() => { setAlunoEditandoId(aluno.id); setNomeEditado(aluno.nome); setMatriculaEditada(aluno.matricula ?? ""); }} accessibilityRole="button" accessibilityLabel={`Editar dados de ${aluno.nome}`} style={{ padding: 8 }}>
                                    <Text style={{ color: "#3F5651", fontWeight: "700", fontSize: 12 }}>Editar</Text>
                                </Pressable>
                                <Pressable onPress={() => reativarAluno(aluno)} accessibilityRole="button" style={{ padding: 8 }}>
                                    <Text style={{ color: "#0F766E", fontWeight: "700", fontSize: 12 }}>Reativar</Text>
                                </Pressable>
                            </View>
                        )}
                        {(aluno.status !== STATUS_ALUNO.ATIVO || aluno.dataMovimentacao || aluno.dataSaida) && (
                            <Pressable onPress={() => mostrarDataMovimentacao(aluno)} accessibilityRole="button" accessibilityLabel={`Ver data da movimentação de ${aluno.nome}`} style={{ padding: 7 }}>
                                <Text style={{ color: "#0F766E", fontWeight: "800", fontSize: 15 }}>ⓘ</Text>
                            </Pressable>
                        )}
                        {aluno.status === STATUS_ALUNO.ATIVO && aluno.turmaAnteriorId && turmasProfessor.some((item) => item.id === aluno.turmaAnteriorId) && (
                            <Pressable onPress={() => voltarParaTurmaAnterior(aluno)} accessibilityRole="button" style={{ padding: 8 }}>
                                <Text style={{ color: "#0F766E", fontWeight: "700", fontSize: 12 }}>Voltar</Text>
                            </Pressable>
                        )}
                    </View>
                    {alunoRemanejamento?.id === aluno.id && (
                        <View style={{ marginTop: 11, paddingTop: 10, borderTopWidth: 1, borderTopColor: "#E5ECE9" }}>
                            <Text style={{ color: "#46615B", marginBottom: 6 }}>Escolha uma turma da mesma disciplina e ano:</Text>
                            {turmasProfessor.filter((destino) => destino.id !== turma.id && destino.disciplina === turma.disciplina && Number(destino.anoLetivo) === Number(turma.anoLetivo)).map((destino) => (
                                <Pressable key={destino.id} onPress={() => moverParaTurma(destino)} style={{ paddingVertical: 8 }}>
                                    <Text style={{ color: "#0F766E", fontWeight: "700" }}>{destino.nome} • {destino.disciplina} • {destino.anoLetivo}</Text>
                                </Pressable>
                            ))}
                            {turmasProfessor.filter((destino) => destino.id !== turma.id && destino.disciplina === turma.disciplina && Number(destino.anoLetivo) === Number(turma.anoLetivo)).length === 0 && (
                                <Text style={{ color: "#71827E", paddingVertical: 8 }}>Não há outra turma compatível do mesmo professor.</Text>
                            )}
                            <Pressable onPress={() => setAlunoRemanejamento(null)} style={{ paddingVertical: 8 }}>
                                <Text style={{ color: "#6D7E7A" }}>Cancelar</Text>
                            </Pressable>
                        </View>
                    )}
                </Cartao>
            ))}
        </Pagina>
    );
}
