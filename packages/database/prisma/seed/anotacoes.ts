export interface AnotacaoDeTeste {
  titulo: string;
  descricao?: string;
  concluida?: boolean;
  criadoEm: string;
}

/** 25 anotações variadas: com e sem descrição, longas, concluídas e com caracteres especiais. */
export const ANOTACOES_DE_TESTE: AnotacaoDeTeste[] = [
  {
    titulo: "Reunião de planejamento do trimestre",
    descricao:
      "Pontos para levar: metas do trimestre, divisão das tarefas entre as equipes e datas das entregas.\nConfirmar com a Marina se a sala grande está livre e enviar a pauta até quinta-feira.",
    criadoEm: "2026-12-28T17:30:00Z",
  },
  { titulo: "Lista de compras", descricao: "Arroz\nFeijão\nCafé\nPão integral\nFrutas", criadoEm: "2026-12-27T13:00:00Z" },
  {
    titulo: "Ideias para o ano novo",
    descricao: "Ler um livro por mês, caminhar três vezes por semana e aprender a cozinhar pratos novos.",
    criadoEm: "2026-12-26T22:15:00Z",
  },
  { titulo: "Pagar a conta de luz", concluida: true, criadoEm: "2026-12-22T11:05:00Z" },
  {
    titulo: "Receita de bolo de cenoura",
    descricao:
      "3 cenouras médias, 4 ovos, 1 xícara de óleo, 2 xícaras de açúcar, 2 xícaras de farinha e 1 colher de fermento. Bater tudo no liquidificador, juntar a farinha à mão e assar por 40 minutos a 180 °C.",
    criadoEm: "2026-12-20T19:40:00Z",
  },
  {
    titulo: "Reunião com a escola",
    descricao: "Levar o boletim e perguntar sobre a adaptação à turma nova.",
    concluida: true,
    criadoEm: "2026-12-17T14:00:00Z",
  },
  {
    titulo: "Roteiro da viagem para Ouro Preto",
    descricao:
      "Dia 1: centro histórico e Praça Tiradentes.\nDia 2: Mina do Chico Rei e Museu da Inconfidência.\nDia 3: passeio de trem até Mariana.",
    criadoEm: "2026-12-14T09:20:00Z",
  },
  { titulo: "Trocar a lâmpada da cozinha", concluida: true, criadoEm: "2026-12-11T20:10:00Z" },
  {
    titulo: "Resumo do livro Hábitos Atômicos",
    descricao: "Mudanças pequenas e constantes valem mais que uma grande mudança. Tornar o hábito óbvio, atraente, fácil e satisfatório.",
    criadoEm: "2026-12-08T23:50:00Z",
  },
  { titulo: "Consulta no dentista", descricao: "Rua das Flores, 120, às 9h30. Levar a radiografia.", criadoEm: "2026-12-03T12:30:00Z" },
  { titulo: "Desconto de 50% na livraria", descricao: "Cupom válido só até domingo.", concluida: true, criadoEm: "2026-11-29T16:45:00Z" },
  {
    titulo: "Estudar TypeScript",
    descricao: "Rever tipos genéricos, uniões discriminadas e inferência. Refazer os exercícios da aula passada.",
    criadoEm: "2026-11-24T21:00:00Z",
  },
  { titulo: "Presente de aniversário da Bia", descricao: "Ela comentou de um livro de fotografia e de uma caneca nova.", criadoEm: "2026-11-19T10:10:00Z" },
  { titulo: "Renovar a carteira de motorista", concluida: true, criadoEm: "2026-11-13T13:25:00Z" },
  {
    titulo: "Notas da aula de história",
    descricao: "Revolução Industrial: máquina a vapor, crescimento das cidades e mudanças nas relações de trabalho.",
    criadoEm: "2026-11-06T18:00:00Z",
  },
  { titulo: "Séries para assistir", descricao: "Dark, Ruptura, O Urso e Cangaço Novo.", criadoEm: "2026-10-30T23:10:00Z" },
  {
    titulo: "Organizar as fotos do celular, separar as da viagem e enviar as melhores para o grupo da família",
    descricao: "Fazer também uma cópia no computador.",
    criadoEm: "2026-10-22T15:35:00Z",
  },
  { titulo: "Treino da semana", descricao: "Segunda: pernas\nQuarta: costas e braços\nSexta: corrida leve de 5 km", criadoEm: "2026-10-15T09:00:00Z" },
  { titulo: "Reunião do condomínio", descricao: "Assuntos: pintura da fachada, portão da garagem e taxa extra.", concluida: true, criadoEm: "2026-10-07T22:30:00Z" },
  { titulo: "Senha do Wi-Fi da casa de praia", descricao: "Está no papel colado na geladeira.", criadoEm: "2026-09-25T17:15:00Z" },
  { titulo: "Arquivo relatorio_final_v2", descricao: "Revisar os números da página 4 antes de enviar.", concluida: true, criadoEm: "2026-09-12T14:50:00Z" },
  {
    titulo: "Ideia de projeto: horta na varanda",
    descricao: "Começar com manjericão, alecrim e cebolinha. Precisa de pelo menos quatro horas de sol por dia.",
    criadoEm: "2026-08-28T11:40:00Z",
  },
  { titulo: "Levar o carro para a revisão", concluida: true, criadoEm: "2026-08-10T12:00:00Z" },
  { titulo: "Frases que gostei", descricao: "“Quem tem um porquê enfrenta qualquer como.”", criadoEm: "2026-07-19T20:20:00Z" },
  { titulo: "Primeira anotação", descricao: "Testando o aplicativo de anotações. 🎉", criadoEm: "2026-07-01T13:00:00Z" },
];
