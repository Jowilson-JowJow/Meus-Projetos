import { useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { entrar, recuperarSenha } from "../../controllers/AuthController";
import Botao from "../components/Botao";
import CampoTexto from "../components/CampoTexto";
import { Cartao, Mensagem, Pagina, Titulo } from "../components/Layout";

export default function LoginScreen({ navigation }) {
    const [email, setEmail] = useState("");
    const [senha, setSenha] = useState("");
    const [mensagem, setMensagem] = useState("");
    const [erro, setErro] = useState(false);
    const [carregando, setCarregando] = useState(false);

    async function fazerLogin() {
        setCarregando(true);
        setMensagem("");
        try {
            await entrar(email, senha);
        } catch (e) {
            setErro(true);
            setMensagem(e.message || "Não foi possível entrar.");
        } finally {
            setCarregando(false);
        }
    }

    async function enviarRecuperacao() {
        setCarregando(true);
        setMensagem("");
        try {
            await recuperarSenha(email);
            setErro(false);
            setMensagem("Enviamos as instruções para o seu e-mail.");
        } catch (e) {
            setErro(true);
            setMensagem(e.message || "Não foi possível enviar o e-mail de recuperação.");
        } finally {
            setCarregando(false);
        }
    }

    return (
        <Pagina>
            <Titulo subtitulo="Acesse suas turmas, avaliações e boletins.">Gestão de Notas</Titulo>
            <Cartao>
                <CampoTexto label="E-mail" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="professor@escola.com" />
                <CampoTexto label="Senha" value={senha} onChangeText={setSenha} secureTextEntry placeholder="Sua senha" autoCapitalize="none" />
                <Mensagem erro={erro}>{mensagem}</Mensagem>
                <Botao titulo="Entrar" onPress={fazerLogin} carregando={carregando} />
                <Pressable onPress={enviarRecuperacao} style={styles.link}>
                    <Text style={styles.linkTexto}>Esqueci minha senha</Text>
                </Pressable>
            </Cartao>
            <Pressable onPress={() => navigation.navigate("Cadastro")} style={styles.link}>
                <Text style={styles.linkTexto}>Criar conta de professor</Text>
            </Pressable>
        </Pagina>
    );
}

const styles = StyleSheet.create({ link: { alignSelf: "center", padding: 12 }, linkTexto: { color: "#0F766E", fontWeight: "700" } });
