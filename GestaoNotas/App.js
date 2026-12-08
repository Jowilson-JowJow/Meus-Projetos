import { useState } from "react";
import { View, Text, Button, ScrollView } from "react-native";
import { cadastrar, entrar, usuarioAtual } from "./src/services/authService";
import { criarTurma, listarTurmas, excluirTurma } from "./src/services/turmaService";
import { criarAlunosEmLote, listarAlunos, excluirAlunosDaTurma } from "./src/services/alunoService";
import { criarAvaliacao, listarAvaliacoes, excluirAvaliacoesDaTurma } from "./src/services/avaliacaoService";
import { salvarNota, listarNotasDaTurma, excluirNotasDaTurma } from "./src/services/notaService";
import Turma from "./src/models/Turma";
import Aluno from "./src/models/Aluno";
import Avaliacao from "./src/models/Avaliacao";
import Nota from "./src/models/Nota";

const EMAIL = "teste@gestaonotas.com";
const SENHA = "teste123";

async function garantirLogin() {
  try {
    return await entrar(EMAIL, SENHA);
  } catch (e) {
    // Primeira vez: a conta de teste ainda não existe, então cadastra
    return await cadastrar("Professor Teste", EMAIL, SENHA);
  }
}

export default function App() {
  const [linhas, setLinhas] = useState([]);
  const [turmaId, setTurmaId] = useState(null);

  const log = (texto) => {
    console.log(texto);
    setLinhas((anterior) => [...anterior, texto]);
  };

  async function rodarTeste() {
    setLinhas([]);
    try {
      const usuario = await garantirLogin();
      const uid = usuario.uid;
      log("1) Login OK");

      const id = await criarTurma(
        new Turma({ professorId: uid, nome: "Turma Teste 1A", disciplina: "Física" }).toFirestore()
      );
      setTurmaId(id);
      log("2) Turma criada: " + id);

      await criarAlunosEmLote(
        ["Ana Souza", "Bruno Lima", "Carla Dias"].map((nome, i) =>
          new Aluno({ professorId: uid, turmaId: id, nome, numeroChamada: i + 1 }).toFirestore()
        )
      );
      const alunos = await listarAlunos(id, uid);
      log("3) Alunos gravados: " + alunos.length);

      const avId = await criarAvaliacao(
        new Avaliacao({ professorId: uid, turmaId: id, bimestre: 1, nome: "Prova 1", peso: 2 }).toFirestore()
      );
      const avs = await listarAvaliacoes(id, uid);
      log("4) Avaliações: " + avs.length);

      const nota = new Nota({ professorId: uid, turmaId: id, alunoId: alunos[0].id, avaliacaoId: avId, bimestre: 1, valor: 8.5 });
      await salvarNota(nota.id, nota.toFirestore());
      // Editar: grava de novo no MESMO id, com outro valor
      const nota2 = new Nota({ professorId: uid, turmaId: id, alunoId: alunos[0].id, avaliacaoId: avId, bimestre: 1, valor: 9 });
      await salvarNota(nota2.id, nota2.toFirestore());
      const notas = await listarNotasDaTurma(id, uid);
      log("5) Notas: " + notas.length + " (esperado 1) | valor: " + notas[0].valor + " (esperado 9)");

      const turmas = await listarTurmas(uid);
      log("6) Turmas do professor: " + turmas.length);
      log("PRONTO. Confira no console do Firebase e depois toque em 'Apagar teste'.");
    } catch (e) {
      log("ERRO: " + (e.code || "") + " " + e.message);
    }
  }

  async function apagarTeste() {
    try {
      const uid = usuarioAtual().uid;
      await excluirNotasDaTurma(turmaId, uid);
      await excluirAlunosDaTurma(turmaId, uid);
      await excluirAvaliacoesDaTurma(turmaId, uid);
      await excluirTurma(turmaId);
      const alunos = await listarAlunos(turmaId, uid);
      log("Apagado. Alunos restantes na turma: " + alunos.length + " (esperado 0)");
      setTurmaId(null);
    } catch (e) {
      log("ERRO ao apagar: " + (e.code || "") + " " + e.message);
    }
  }

  return (
    <View style={{ flex: 1, paddingTop: 60, paddingHorizontal: 16 }}>
      <Button title="Rodar teste do Firebase" onPress={rodarTeste} />
      <View style={{ height: 12 }} />
      <Button title="Apagar teste" onPress={apagarTeste} disabled={!turmaId} />
      <ScrollView style={{ marginTop: 16 }}>
        {linhas.map((l, i) => (
          <Text key={i} style={{ marginBottom: 6 }}>{l}</Text>
        ))}
      </ScrollView>
    </View>
  );
}