import { StyleSheet, Text, TextInput, View } from "react-native";

export default function CampoTexto({
    label,
    value,
    onChangeText,
    placeholder,
    keyboardType = "default",
    secureTextEntry = false,
    multiline = false,
    editable = true,
    autoCapitalize = "sentences",
    maxLength,
}) {
    return (
        <View style={styles.grupo}>
            {!!label && <Text style={styles.label}>{label}</Text>}
            <TextInput
                value={value}
                onChangeText={onChangeText}
                placeholder={placeholder}
                placeholderTextColor="#7A8A87"
                keyboardType={keyboardType}
                secureTextEntry={secureTextEntry}
                multiline={multiline}
                editable={editable}
                autoCapitalize={autoCapitalize}
                maxLength={maxLength}
                style={[styles.input, multiline && styles.multiline, !editable && styles.desabilitado]}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    grupo: { gap: 7, marginBottom: 14 },
    label: { color: "#24423D", fontWeight: "600", fontSize: 14 },
    input: { minHeight: 48, paddingHorizontal: 13, borderRadius: 11, borderWidth: 1, borderColor: "#C8D6D2", backgroundColor: "#FFFFFF", color: "#17302C", fontSize: 16 },
    multiline: { minHeight: 96, textAlignVertical: "top", paddingVertical: 12 },
    desabilitado: { backgroundColor: "#EEF2F1", color: "#63736F" },
});
