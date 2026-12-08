import { ActivityIndicator, Pressable, StyleSheet, Text } from "react-native";

export default function Botao({
    titulo,
    onPress,
    secundario = false,
    disabled = false,
    carregando = false,
    compacto = false,
}) {
    return (
        <Pressable
            accessibilityRole="button"
            disabled={disabled || carregando}
            onPress={onPress}
            style={({ pressed }) => [
                styles.botao,
                secundario && styles.secundario,
                compacto && styles.compacto,
                (disabled || carregando) && styles.desabilitado,
                pressed && !disabled && styles.pressionado,
            ]}
        >
            {carregando ? (
                <ActivityIndicator color={secundario ? "#0F766E" : "#FFFFFF"} />
            ) : (
                <Text style={[styles.texto, secundario && styles.textoSecundario]}>{titulo}</Text>
            )}
        </Pressable>
    );
}

const styles = StyleSheet.create({
    botao: { minHeight: 48, paddingHorizontal: 16, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: "#0F766E" },
    secundario: { backgroundColor: "#E6F4F1", borderWidth: 1, borderColor: "#A7D8CE" },
    compacto: { minHeight: 38, paddingHorizontal: 12, borderRadius: 10 },
    desabilitado: { opacity: 0.55 },
    pressionado: { opacity: 0.82 },
    texto: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
    textoSecundario: { color: "#0F766E" },
});
