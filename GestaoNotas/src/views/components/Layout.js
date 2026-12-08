import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export function Pagina({ children, rolar = true }) {
    const Conteudo = rolar ? ScrollView : View;
    return (
        <SafeAreaView style={styles.safe} edges={["top", "right", "bottom", "left"]}>
            <Conteudo style={styles.conteudo} contentContainerStyle={rolar ? styles.containerRolavel : undefined} keyboardShouldPersistTaps="handled">
                {children}
            </Conteudo>
        </SafeAreaView>
    );
}

export function Titulo({ children, subtitulo }) {
    return (
        <View style={styles.tituloContainer}>
            <Text style={styles.titulo}>{children}</Text>
            {!!subtitulo && <Text style={styles.subtitulo}>{subtitulo}</Text>}
        </View>
    );
}

export function Cartao({ children, style }) {
    return <View style={[styles.cartao, style]}>{children}</View>;
}

export function Mensagem({ children, erro = false }) {
    if (!children) return null;
    return <Text accessibilityRole={erro ? "alert" : undefined} style={[styles.mensagem, erro && styles.erro]}>{children}</Text>;
}

export function Separador() {
    return <View style={styles.separador} />;
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: "#F4F8F6" },
    conteudo: { flex: 1 },
    containerRolavel: { padding: 18, paddingBottom: 32 },
    tituloContainer: { marginBottom: 18 },
    titulo: { color: "#15342E", fontSize: 25, fontWeight: "800" },
    subtitulo: { color: "#5F716C", fontSize: 14, marginTop: 5, lineHeight: 20 },
    cartao: { backgroundColor: "#FFFFFF", borderRadius: 14, borderWidth: 1, borderColor: "#E1EAE7", padding: 15, marginBottom: 14 },
    mensagem: { color: "#24644F", marginTop: 8, marginBottom: 8, lineHeight: 20 },
    erro: { color: "#A12B2B" },
    separador: { height: 1, backgroundColor: "#E5ECE9", marginVertical: 12 },
});
