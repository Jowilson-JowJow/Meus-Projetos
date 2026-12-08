import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { observarSessao } from "./src/controllers/AuthController";
import AppNavigator from "./src/views/navigation/AppNavigator";

export default function App() {
    const [usuario, setUsuario] = useState(undefined);

    useEffect(() => observarSessao(setUsuario), []);

    return (
        <SafeAreaProvider>
            {usuario === undefined ? (
                <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#F4F8F6" }}>
                    <ActivityIndicator size="large" color="#0F766E" />
                </View>
            ) : (
                <AppNavigator usuario={usuario} />
            )}
        </SafeAreaProvider>
    );
}
