import { useState } from "react";
import { criarTurma } from "../../controllers/TurmaController";
import Botao from "../components/Botao";
import CampoTexto from "../components/CampoTexto";
import { Cartao, Mensagem, Pagina, Titulo } from "../components/Layout";

export default function NovaTurmaScreen({ navigation, usuario }) {
    const [nome, setNome] = useState("");
    const [disciplina, setDisciplina] = useState("");
    const [serie, setSerie] = useState("");
    const [anoLetivo, setAnoLetivo] = useState(String(new Date().getFullYear()));
    const [erro, setErro] = useState("");
    const [carregando, setCarregando] = useState(false);

    async function salvar() {
        setCarregando(true);
        setErro("");
        try {
            const id = await criarTurma({ nome, disciplina, serie, anoLetivo }, usuario.uid);
            navigation.replace("TurmaDetalhe", {
                turma: { id, nome: nome.trim(), disciplina: disciplina.trim(), serie: serie.trim(), anoLetivo: Number(anoLetivo), professorId: usuario.uid },
            });
        } catch (e) {
            setErro(e.message || "Não foi possível criar a turma.");
        } finally {
            setCarregando(false);
        }
    }

    return (
        <Pagina>
            <Titulo subtitulo="A turma fica vinculada à sua conta de professor.">Nova turma</Titulo>
            <Cartao>
                <CampoTexto label="Nome da turma" value={nome} onChangeText={setNome} placeholder="Ex.: 7º A" />
                <CampoTexto label="Disciplina" value={disciplina} onChangeText={setDisciplina} placeholder="Ex.: Matemática" />
                <CampoTexto label="Série/ano (opcional)" value={serie} onChangeText={setSerie} placeholder="Ex.: 7º ano" />
                <CampoTexto label="Ano letivo" value={anoLetivo} onChangeText={setAnoLetivo} keyboardType="number-pad" maxLength={4} />
                <Mensagem erro>{erro}</Mensagem>
                <Botao titulo="Salvar turma" onPress={salvar} carregando={carregando} />
            </Cartao>
        </Pagina>
    );
}
