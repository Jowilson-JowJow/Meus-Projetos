import { Pressable, Text } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { sair } from "../../controllers/AuthController";
import LoginScreen from "../screens/LoginScreen";
import CadastroScreen from "../screens/CadastroScreen";
import TurmasScreen from "../screens/TurmasScreen";
import NovaTurmaScreen from "../screens/NovaTurmaScreen";
import TurmaDetalheScreen from "../screens/TurmaDetalheScreen";
import AvaliacoesScreen from "../screens/AvaliacoesScreen";
import LancarNotasScreen from "../screens/LancarNotasScreen";
import LancarNotasBimestreScreen from "../screens/LancarNotasBimestreScreen";
import BoletimScreen from "../screens/BoletimScreen";

const Stack = createNativeStackNavigator();

export default function AppNavigator({ usuario }) {
    return (
        <NavigationContainer>
            <Stack.Navigator
                screenOptions={{
                    headerStyle: { backgroundColor: "#F4F8F6" },
                    headerTintColor: "#15342E",
                    headerTitleStyle: { fontWeight: "700" },
                    contentStyle: { backgroundColor: "#F4F8F6" },
                }}
            >
                {usuario ? (
                    <>
                        <Stack.Screen
                            name="Turmas"
                            options={{
                                title: "Minhas turmas",
                                headerRight: () => (
                                    <Pressable onPress={sair} hitSlop={10}>
                                        <Text style={{ color: "#0F766E", fontWeight: "700" }}>Sair</Text>
                                    </Pressable>
                                ),
                            }}
                        >
                            {(props) => <TurmasScreen {...props} usuario={usuario} />}
                        </Stack.Screen>
                        <Stack.Screen name="NovaTurma" options={{ title: "Nova turma" }}>
                            {(props) => <NovaTurmaScreen {...props} usuario={usuario} />}
                        </Stack.Screen>
                        <Stack.Screen name="TurmaDetalhe" options={({ route }) => ({ title: route.params?.turma?.nome ?? "Turma" })}>
                            {(props) => <TurmaDetalheScreen {...props} usuario={usuario} />}
                        </Stack.Screen>
                        <Stack.Screen name="Avaliacoes" options={{ title: "Avaliações" }}>
                            {(props) => <AvaliacoesScreen {...props} usuario={usuario} />}
                        </Stack.Screen>
                        <Stack.Screen name="LancarNotas" options={({ route }) => ({ title: route.params?.avaliacao?.nome ?? "Lançar notas" })}>
                            {(props) => <LancarNotasScreen {...props} usuario={usuario} />}
                        </Stack.Screen>
                        <Stack.Screen name="LancarNotasBimestre" options={({ route }) => ({ title: `${route.params?.bimestre}º bimestre` })}>
                            {(props) => <LancarNotasBimestreScreen {...props} usuario={usuario} />}
                        </Stack.Screen>
                        <Stack.Screen name="Boletim" options={{ title: "Boletim da turma" }}>
                            {(props) => <BoletimScreen {...props} usuario={usuario} />}
                        </Stack.Screen>
                    </>
                ) : (
                    <>
                        <Stack.Screen name="Login" component={LoginScreen} options={{ title: "Entrar" }} />
                        <Stack.Screen name="Cadastro" component={CadastroScreen} options={{ title: "Cadastro" }} />
                    </>
                )}
            </Stack.Navigator>
        </NavigationContainer>
    );
}
