import { Pressable, StyleSheet, Text, View } from "react-native";

export default function CardTurma({ turma, onPress }) {
    return (
        <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && styles.pressionado]}>
            <View style={styles.topo}>
                <Text style={styles.nome}>{turma.nome}</Text>
                <Text style={styles.ano}>{turma.anoLetivo}</Text>
            </View>
            <Text style={styles.disciplina}>{turma.disciplina}</Text>
            {!!turma.serie && <Text style={styles.serie}>{turma.serie}</Text>}
        </Pressable>
    );
}

const styles = StyleSheet.create({
    card: { padding: 16, marginBottom: 12, borderRadius: 14, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E1EAE7" },
    pressionado: { opacity: 0.8 },
    topo: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
    nome: { color: "#17302C", fontSize: 18, fontWeight: "700", flexShrink: 1 },
    ano: { color: "#0F766E", fontWeight: "700" },
    disciplina: { color: "#46615B", marginTop: 7, fontSize: 15 },
    serie: { color: "#71827E", marginTop: 3, fontSize: 13 },
});
