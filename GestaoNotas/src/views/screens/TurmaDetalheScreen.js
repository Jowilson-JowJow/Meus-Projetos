import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { escolherArquivoDeAlunos, lerImportacaoDeAlunos, salvarAlunosImportados, listarAlunosDaTurma, alterarSituacaoAluno, cadastrarAlunoTransferido, remanejarAluno } from "../../controllers/AlunoController";
import { listarTurmasDoProfessor } from "../../controllers/TurmaController";
import { STATUS_ALUNO } from "../../utils/constants";
import Botao from "../components/Botao";
import CampoTexto from "../components/CampoTexto";
import { Cartao, Mensagem, Pagina, Separador, Titulo } from "../components/Layout";

const MESES = ["1º bimestre", "2º bimestre", "3º bimestre", "4º bimestre"];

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

    async function moverParaTurma(turmaDestino) {
        if (!alunoRemanejamento) return;
        setCarregando(true);
        setMensagem("");
        setErro(false);
        try {
            await remanejarAluno(alunoRemanejamento.id, turma.id, turmaDestino.id, usuario.uid);
            setMensagem(`${alunoRemanejamento.nome} foi remanejado para ${turmaDestino.nome}; as notas e médias anteriores foram preservadas.`);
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
                <Botao titulo="Boletim e relatórios" secundario onPress={() => navigation.navigate("Boletim", { turma })} />
                <Botao titulo={mostrarCadastro ? "Fechar cadastro de transferido" : "Cadastrar aluno transferido"} secundario onPress={() => setMostrarCadastro((v) => !v)} />
                <Botao titulo="Importar lista do Excel" secundario onPress={lerPlanilha} carregando={carregando} />
            </View>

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
                    {previsualizacao.alunos.slice(0, 8).map((aluno, indice) => (
                        <Text key={`${aluno.nome}-${indice}`} style={{ color: "#24423D", marginTop: 5 }}>
                            {aluno.numeroChamada ?? indice + 1}. {aluno.nome}
                        </Text>
                    ))}
                    {previsualizacao.alunos.length > 8 && <Text style={{ color: "#5F716C", marginTop: 5 }}>e mais {previsualizacao.alunos.length - 8} aluno(s)</Text>}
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
                        </View>
                        {aluno.status === STATUS_ALUNO.ATIVO && (
                            <View style={{ flexDirection: "row", gap: 6 }}>
                                <Pressable onPress={() => setAlunoRemanejamento(aluno)} accessibilityRole="button" style={{ padding: 8 }}>
                                    <Text style={{ color: "#0F766E", fontWeight: "700", fontSize: 12 }}>Remanejar</Text>
                                </Pressable>
                                <Pressable onPress={() => marcarSaida(aluno)} accessibilityRole="button" style={{ padding: 8 }}>
                                    <Text style={{ color: "#9A3D32", fontWeight: "700", fontSize: 12 }}>Saiu</Text>
                                </Pressable>
                            </View>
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
