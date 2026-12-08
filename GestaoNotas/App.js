import { useState } from "react";
import { View, Text, Button, ScrollView } from "react-native";
import { escolherArquivo, lerAlunosDoArquivo } from "./src/services/excelService";

export default function App() {
  const [resultado, setResultado] = useState(null);
  const [mensagem, setMensagem] = useState("");

  async function escolher() {
    setMensagem("");
    setResultado(null);
    try {
      const arquivo = await escolherArquivo();
      if (!arquivo) {
        setMensagem("Seleção cancelada.");
        return;
      }
      const r = await lerAlunosDoArquivo(arquivo);
      console.log(arquivo.name, JSON.stringify(r));
      setResultado({ ...r, nomeArquivo: arquivo.name });
    } catch (e) {
      setMensagem("ERRO: " + e.message);
    }
  }

  return (
    <View style={{ flex: 1, paddingTop: 60, paddingHorizontal: 16 }}>
      <Button title="Escolher planilha" onPress={escolher} />
      {mensagem !== "" && <Text style={{ marginTop: 16 }}>{mensagem}</Text>}
      {resultado && (
        <ScrollView style={{ marginTop: 16 }}>
          <Text style={{ fontWeight: "bold" }}>{resultado.nomeArquivo}</Text>
          <Text>
            Alunos válidos: {resultado.alunos.length} | Linhas vazias: {resultado.ignoradas} | Avisos:{" "}
            {resultado.avisos.length} | Erros: {resultado.erros.length}
          </Text>
          <Text>
            Colunas: nome={resultado.colunas?.nome} matrícula={resultado.colunas?.matricula ?? "-"} chamada=
            {resultado.colunas?.numeroChamada ?? "-"}
          </Text>
          <Text style={{ marginTop: 10, fontWeight: "bold" }}>Alunos (chamada | nome | matrícula):</Text>
          {resultado.alunos.map((a, i) => (
            <Text key={i}>
              {a.numeroChamada ?? "-"} | {a.nome} | {a.matricula || "-"}
            </Text>
          ))}
          {resultado.avisos.length > 0 && <Text style={{ marginTop: 10, fontWeight: "bold" }}>Avisos:</Text>}
          {resultado.avisos.map((t, i) => (
            <Text key={"a" + i}>• {t}</Text>
          ))}
          {resultado.erros.length > 0 && <Text style={{ marginTop: 10, fontWeight: "bold" }}>Erros:</Text>}
          {resultado.erros.map((t, i) => (
            <Text key={"e" + i}>• {t}</Text>
          ))}
        </ScrollView>
      )}
    </View>
  );
}