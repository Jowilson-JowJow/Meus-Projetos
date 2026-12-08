import { Pressable, ScrollView, StyleSheet, Text } from "react-native";
import { BIMESTRES, NOME_BIMESTRE } from "../../utils/constants";

export default function SeletorBimestre({ valor, onChange }) {
    return (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.container}>
            {BIMESTRES.map((bimestre) => {
                const ativo = Number(valor) === bimestre;
                return (
                    <Pressable
                        key={bimestre}
                        accessibilityRole="button"
                        accessibilityState={{ selected: ativo }}
                        onPress={() => onChange(bimestre)}
                        style={[styles.item, ativo && styles.ativo]}
                    >
                        <Text style={[styles.texto, ativo && styles.textoAtivo]}>{NOME_BIMESTRE[bimestre]}</Text>
                    </Pressable>
                );
            })}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { gap: 8, paddingVertical: 6 },
    item: { paddingHorizontal: 13, paddingVertical: 9, borderRadius: 10, backgroundColor: "#EAF0EE" },
    ativo: { backgroundColor: "#0F766E" },
    texto: { color: "#3F5651", fontWeight: "600", fontSize: 13 },
    textoAtivo: { color: "#FFFFFF" },
});
