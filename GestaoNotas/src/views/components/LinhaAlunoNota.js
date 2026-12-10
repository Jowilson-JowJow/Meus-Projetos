import { StyleSheet, Text, TextInput, View } from "react-native";

export default function LinhaAlunoNota({ aluno, valor, onChangeText, somenteLeitura = false, inputRef, onSubmitEditing, returnKeyType = "next" }) {
    return (
        <View style={styles.linha}>
            <View style={styles.identificacao}>
                <Text style={styles.numero}>{aluno.numeroChamada ?? "—"}</Text>
                <View style={styles.nomeContainer}>
                    <Text style={styles.nome} numberOfLines={2}>{aluno.nome}</Text>
                    {aluno.status && aluno.status !== "ativo" && <Text style={styles.status}>{aluno.status}</Text>}
                </View>
            </View>
            <TextInput
                accessibilityLabel={`Nota de ${aluno.nome}`}
                ref={inputRef}
                value={valor}
                onChangeText={onChangeText}
                onSubmitEditing={onSubmitEditing}
                editable={!somenteLeitura}
                keyboardType="decimal-pad"
                returnKeyType={returnKeyType}
                blurOnSubmit={false}
                placeholder="—"
                maxLength={5}
                style={[styles.nota, somenteLeitura && styles.notaDesabilitada]}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    linha: { minHeight: 62, paddingVertical: 8, flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderBottomWidth: 1, borderBottomColor: "#E5ECE9", gap: 10 },
    identificacao: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
    numero: { width: 34, color: "#6D7E7A", textAlign: "center", fontWeight: "700" },
    nomeContainer: { flex: 1 },
    nome: { color: "#17302C", fontSize: 15, fontWeight: "600" },
    status: { color: "#9A5A00", fontSize: 12, marginTop: 2, textTransform: "capitalize" },
    nota: { width: 70, height: 42, borderWidth: 1, borderColor: "#C8D6D2", backgroundColor: "#FFFFFF", borderRadius: 10, textAlign: "center", color: "#17302C", fontSize: 16 },
    notaDesabilitada: { backgroundColor: "#EEF2F1", color: "#75837F" },
});
