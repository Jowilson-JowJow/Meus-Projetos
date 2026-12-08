import { useState } from "react";
import { cadastrar } from "../../controllers/AuthController";
import Botao from "../components/Botao";
import CampoTexto from "../components/CampoTexto";
import { Cartao, Mensagem, Pagina, Titulo } from "../components/Layout";

export default function CadastroScreen() {
    const [nome, setNome] = useState("");
    const [email, setEmail] = useState("");
    const [senha, setSenha] = useState("");
    const [mensagem, setMensagem] = useState("");
    const [carregando, setCarregando] = useState(false);

    async function criarConta() {
        setCarregando(true);
        setMensagem("");
        try {
            await cadastrar(nome, email, senha);
        } catch (e) {
            setMensagem(e.message || "Não foi possível criar a conta.");
        } finally {
            setCarregando(false);
        }
    }

    return (
        <Pagina>
            <Titulo subtitulo="Use seu e-mail para criar o acesso do professor.">Criar conta</Titulo>
            <Cartao>
                <CampoTexto label="Nome" value={nome} onChangeText={setNome} placeholder="Seu nome" />
                <CampoTexto label="E-mail" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="professor@escola.com" />
                <CampoTexto label="Senha" value={senha} onChangeText={setSenha} secureTextEntry autoCapitalize="none" placeholder="Mínimo de 6 caracteres" />
                <Mensagem erro>{mensagem}</Mensagem>
                <Botao titulo="Cadastrar" onPress={criarConta} carregando={carregando} />
            </Cartao>
        </Pagina>
    );
}
