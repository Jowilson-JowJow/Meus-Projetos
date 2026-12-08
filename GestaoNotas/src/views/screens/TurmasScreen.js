import { useCallback, useState } from "react";
import { ActivityIndicator, Text } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { listarTurmasDoProfessor } from "../../controllers/TurmaController";
import Botao from "../components/Botao";
import CardTurma from "../components/CardTurma";
import { Mensagem, Pagina, Titulo } from "../components/Layout";

export default function TurmasScreen({ navigation, usuario }) {
    const [turmas, setTurmas] = useState([]);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState("");

    const carregar = useCallback(async () => {
        setCarregando(true);
        setErro("");
        try {
            setTurmas(await listarTurmasDoProfessor(usuario.uid));
        } catch (e) {
            setErro(e.message || "Não foi possível carregar as turmas.");
        } finally {
            setCarregando(false);
        }
    }, [usuario.uid]);

    useFocusEffect(useCallback(() => { carregar(); }, [carregar]));

    return (
        <Pagina>
            <Titulo subtitulo="Cada turma reúne uma disciplina, avaliações, alunos e boletins.">Suas turmas</Titulo>
            <Botao titulo="Criar turma" onPress={() => navigation.navigate("NovaTurma")} />
            <Mensagem erro>{erro}</Mensagem>
            {carregando ? (
                <ActivityIndicator style={{ marginTop: 28 }} size="large" color="#0F766E" />
            ) : turmas.length === 0 ? (
                <Text style={{ color: "#5F716C", marginTop: 24, textAlign: "center", lineHeight: 22 }}>
                    Você ainda não tem turmas cadastradas. Crie uma turma para começar.
                </Text>
            ) : (
                turmas.map((turma) => (
                    <CardTurma
                        key={turma.id}
                        turma={turma}
                        onPress={() => navigation.navigate("TurmaDetalhe", { turma })}
                    />
                ))
            )}
        </Pagina>
    );
}
