// @vitest-environment jsdom
import type { AnotacaoResumida } from "@app/shared";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { MaisAnotacoes } from "@/lib/anotacoes/acoes";
import { SEM_FILTROS } from "@/lib/anotacoes/filtros";
import type { ResultadoAcao } from "@/lib/anotacoes/estado-formulario";

import { AnuncioResultado } from "../AnuncioResultado";
import { ListaAnotacoes } from "../ListaAnotacoes";

// As ações rodam no servidor: do ponto de vista da tela, são chamadas de rede.
const carregarMais = vi.hoisted(() => vi.fn<() => Promise<MaisAnotacoes | null>>());
const definirConclusao = vi.hoisted(() => vi.fn<(id: string, concluida: boolean) => Promise<ResultadoAcao>>());
vi.mock("@/lib/anotacoes/acoes", () => ({ carregarMaisAnotacoes: carregarMais, definirConclusao }));

const refresh = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", async (importar) => ({ ...(await importar<object>()), useRouter: () => ({ refresh }) }));

const criar = (de: number, ate: number): AnotacaoResumida[] =>
  Array.from({ length: ate - de + 1 }, (_, i) => ({
    id: String(de + i),
    titulo: `Nota ${de + i}`,
    destaquesTitulo: [],
    resumo: "",
    destaquesResumo: [],
    concluida: false,
    versaoImagem: null,
    criadoEm: "2026-01-01T12:00:00.000Z",
  }));
/** Resposta que só chega quando o teste chamar `resolve`. */
function respostaPendente<T = MaisAnotacoes>() {
  let resolve: (resposta: T) => void = () => {};
  const promise = new Promise<T>((pronto) => (resolve = pronto));
  return { promise, resolve };
}
const titulos = () => screen.getAllByRole("heading").map((h) => h.textContent);
const botao = () => screen.getByRole("button", { name: "Carregar mais" });

const caixa = (numero: number) => screen.getByRole("checkbox", { name: `Concluída: Nota ${numero}` });

beforeEach(() => {
  carregarMais.mockReset();
  refresh.mockReset();
  definirConclusao.mockReset().mockResolvedValue({});
});

describe("ListaAnotacoes", () => {
  it("mostra título, resumo, data e o selo só nas concluídas", () => {
    const [primeira, segunda] = criar(1, 2) as [AnotacaoResumida, AnotacaoResumida];
    const primeiraPagina = { anotacoes: [{ ...primeira, resumo: "Começo do texto", concluida: true }, segunda], total: 2 };
    render(<ListaAnotacoes filtros={SEM_FILTROS} primeiraPagina={primeiraPagina} />);

    const [concluida, aberta] = screen.getAllByRole("listitem");
    expect(concluida).toHaveTextContent("Nota 1Começo do texto01/01/2026Concluída");
    expect(aberta).not.toHaveTextContent("Concluída");
    expect(screen.queryByRole("button", { name: "Carregar mais" })).not.toBeInTheDocument();
  });

  it("mostra a miniatura só em quem tem imagem, sem passar pelo otimizador", () => {
    const [primeira, segunda] = criar(1, 2) as [AnotacaoResumida, AnotacaoResumida];
    render(
      <ListaAnotacoes filtros={SEM_FILTROS} primeiraPagina={{ anotacoes: [{ ...primeira, versaoImagem: "abc" }, segunda], total: 2 }} />,
    );
    const miniaturas = screen.getAllByRole("img");
    expect(miniaturas).toHaveLength(1);
    expect(miniaturas[0]).toHaveAttribute("src", "/anotacoes/1/imagem?v=abc");
    expect(miniaturas[0]).not.toHaveAttribute("srcset");
  });

  it("mostra o total de resultados, e não só os carregados", () => {
    render(<ListaAnotacoes filtros={SEM_FILTROS} primeiraPagina={{ anotacoes: criar(1, 20), total: 45 }} />);
    expect(screen.getByText("45 anotações")).toBeInTheDocument();
  });

  it("diferencia painel vazio de busca sem resultado", () => {
    const { rerender } = render(<ListaAnotacoes filtros={SEM_FILTROS} primeiraPagina={{ anotacoes: [], total: 0 }} />);
    expect(screen.getByRole("heading", { name: "Crie sua primeira anotação" })).toBeInTheDocument();

    rerender(<ListaAnotacoes filtros={{ busca: "xyz", situacao: "todas" }} primeiraPagina={{ anotacoes: [], total: 0 }} />);
    expect(screen.getByRole("heading", { name: "Nenhuma anotação encontrada" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Limpar filtros" })).toHaveAttribute("href", "/anotacoes");
  });

  it.each([
    [{ busca: "xyz", situacao: "todas" }, "Nenhuma anotação contém “xyz” no título ou na descrição."],
    [{ busca: "xyz", situacao: "ativas" }, "Nenhuma anotação ativa contém “xyz” no título ou na descrição."],
    [{ busca: "", situacao: "concluidas" }, "Você não tem anotações concluídas."],
  ] as const)("sem resultado para %j, explica o que foi procurado", (filtros, texto) => {
    render(<ListaAnotacoes filtros={filtros} primeiraPagina={{ anotacoes: [], total: 0 }} />);
    expect(screen.getByRole("heading", { name: "Nenhuma anotação encontrada" })).toBeInTheDocument();
    expect(screen.getByText(texto)).toBeInTheDocument();
  });

  it("destaca a busca no título e no resumo, sem interpretar HTML", () => {
    const [nota] = criar(1, 1) as [AnotacaoResumida];
    const anotacao = {
      ...nota,
      titulo: "Reunião <b>geral</b>",
      destaquesTitulo: [{ inicio: 0, fim: 7 }, { inicio: 8, fim: 11 }],
      resumo: "da reunião",
      destaquesResumo: [{ inicio: 3, fim: 10 }],
    };
    render(<ListaAnotacoes filtros={SEM_FILTROS} primeiraPagina={{ anotacoes: [anotacao], total: 1 }} />);

    expect(screen.getAllByRole("mark").map((m) => m.textContent)).toEqual(["Reunião", "<b>", "reunião"]);
    expect(screen.getByRole("link")).toHaveTextContent("Reunião <b>geral</b>");
    expect(screen.getByRole("listitem")).toHaveTextContent("da reunião");
  });

  it("anuncia o resultado de cada busca em uma região que já estava na tela", () => {
    const tela = (total: number, filtros = SEM_FILTROS) => (
      <AnuncioResultado>
        <ListaAnotacoes key={filtros.busca} filtros={filtros} primeiraPagina={{ anotacoes: criar(1, total), total }} />
      </AnuncioResultado>
    );
    const { rerender } = render(tela(2));
    const [regiao] = screen.getAllByRole("status");
    expect(regiao).toHaveTextContent("Resultado: 2 anotações");

    rerender(tela(1, { busca: "a", situacao: "todas" }));
    expect(regiao).toHaveTextContent("Resultado: 1 anotação");
    rerender(tela(0, { busca: "ab", situacao: "todas" }));
    expect(regiao).toHaveTextContent("Nenhuma anotação encontrada");
    expect(screen.getAllByRole("status")[0]).toBe(regiao);
  });

  it("acrescenta a página seguinte sem repetir itens e leva o foco à primeira nova", async () => {
    carregarMais.mockResolvedValue({ anotacoes: criar(20, 25), total: 25, isListaInteira: false });
    render(<ListaAnotacoes filtros={{ busca: "nota", situacao: "todas" }} primeiraPagina={{ anotacoes: criar(1, 20), total: 25 }} />);

    await userEvent.click(botao());

    await waitFor(() => expect(titulos()).toEqual(criar(1, 25).map((a) => a.titulo)));
    expect(carregarMais).toHaveBeenCalledWith({ busca: "nota", situacao: "todas" }, { quantidade: 20, total: 25 });
    expect(screen.getAllByRole("listitem")[20]).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Carregar mais" })).not.toBeInTheDocument();
  });

  it("troca a lista toda quando ela mudou no servidor", async () => {
    carregarMais.mockResolvedValue({ anotacoes: criar(3, 42), total: 50, isListaInteira: true });
    render(<ListaAnotacoes filtros={SEM_FILTROS} primeiraPagina={{ anotacoes: criar(1, 20), total: 52 }} />);

    await userEvent.click(botao());

    await waitFor(() => expect(titulos()).toEqual(criar(3, 42).map((a) => a.titulo)));
    expect(screen.getByText("50 anotações")).toBeInTheDocument();
  });

  it("faz um só pedido em clique duplo", async () => {
    const { promise, resolve } = respostaPendente();
    carregarMais.mockReturnValue(promise);
    render(<ListaAnotacoes filtros={SEM_FILTROS} primeiraPagina={{ anotacoes: criar(1, 20), total: 60 }} />);

    await userEvent.dblClick(botao());
    await userEvent.click(screen.getByRole("button", { name: "Carregando…" }));
    resolve({ anotacoes: criar(21, 40), total: 60, isListaInteira: false });

    await waitFor(() => expect(titulos()).toHaveLength(40));
    expect(carregarMais).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["a api falha", () => Promise.resolve(null)],
    ["a rede cai", () => Promise.reject(new TypeError("Failed to fetch"))],
  ])("quando %s, avisa, mantém a lista e deixa tentar de novo", async (_caso, falha) => {
    carregarMais.mockImplementationOnce(falha);
    carregarMais.mockResolvedValueOnce({ anotacoes: criar(21, 25), total: 25, isListaInteira: false });
    render(<ListaAnotacoes filtros={SEM_FILTROS} primeiraPagina={{ anotacoes: criar(1, 20), total: 25 }} />);

    await userEvent.click(botao());
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível carregar mais anotações");
    expect(titulos()).toHaveLength(20);

    // O aviso aparece um instante antes de o botão deixar de dizer "Carregando…".
    await userEvent.click(await screen.findByRole("button", { name: "Carregar mais" }));
    await waitFor(() => expect(titulos()).toHaveLength(25));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("recomeça quando chega uma primeira página nova e descarta o pedido antigo", async () => {
    const { promise, resolve } = respostaPendente();
    carregarMais.mockReturnValue(promise);
    const { rerender } = render(<ListaAnotacoes filtros={SEM_FILTROS} primeiraPagina={{ anotacoes: criar(1, 20), total: 40 }} />);
    await userEvent.click(botao());

    rerender(<ListaAnotacoes filtros={SEM_FILTROS} primeiraPagina={{ anotacoes: criar(100, 119), total: 41 }} />);
    resolve({ anotacoes: criar(21, 40), total: 40, isListaInteira: false });

    expect(await screen.findByRole("button", { name: "Carregar mais" })).toBeInTheDocument();
    expect(titulos()).toEqual(criar(100, 119).map((a) => a.titulo));
  });

  it("o card tem um link para a anotação, separado da caixa de concluir", () => {
    render(<ListaAnotacoes filtros={SEM_FILTROS} primeiraPagina={{ anotacoes: criar(1, 1), total: 1 }} />);
    const link = screen.getByRole("link", { name: "Nota 1" });
    expect(link).toHaveAttribute("href", "/anotacoes/1");
    expect(link).not.toContainElement(caixa(1));
    expect(caixa(1).closest("a")).toBeNull();
  });

  describe("concluir no card", () => {
    it("muda na hora, avisa e mantém as páginas já carregadas", async () => {
      carregarMais.mockResolvedValue({ anotacoes: criar(21, 25), total: 25, isListaInteira: false });
      render(<ListaAnotacoes filtros={SEM_FILTROS} primeiraPagina={{ anotacoes: criar(1, 20), total: 25 }} />);
      await userEvent.click(botao());
      await waitFor(() => expect(titulos()).toHaveLength(25));
      const { promise, resolve } = respostaPendente<ResultadoAcao>();
      definirConclusao.mockReturnValueOnce(promise);

      await userEvent.click(caixa(22));
      expect(caixa(22)).toBeChecked();
      expect(screen.getAllByRole("listitem")[21]).toHaveTextContent("Concluída");
      resolve({});

      expect(await screen.findByText("Anotação concluída")).toBeInTheDocument();
      expect(definirConclusao).toHaveBeenLastCalledWith("22", true);
      await userEvent.click(caixa(22));
      expect(await screen.findByText("Anotação reaberta")).toBeInTheDocument();
      expect(definirConclusao).toHaveBeenLastCalledWith("22", false);
      expect(caixa(22)).not.toBeChecked();
      expect(titulos()).toHaveLength(25);
    });

    it.each([
      ["a api recusa", () => Promise.resolve({ erro: "Esta anotação não foi encontrada." }), "Esta anotação não foi encontrada."],
      ["a rede cai", () => Promise.reject(new TypeError("Failed to fetch")), "Não foi possível mudar a situação"],
    ])("quando %s, volta ao estado anterior e avisa", async (_caso, falha, mensagem) => {
      definirConclusao.mockImplementationOnce(falha);
      render(<ListaAnotacoes filtros={SEM_FILTROS} primeiraPagina={{ anotacoes: criar(1, 2), total: 2 }} />);

      await userEvent.click(caixa(1));

      expect(await screen.findByRole("alert")).toHaveTextContent(mensagem);
      expect(caixa(1)).not.toBeChecked();
      await userEvent.click(screen.getByRole("button", { name: "Fechar aviso" }));
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      // Dá para tentar de novo.
      await userEvent.click(caixa(1));
      expect(await screen.findByText("Anotação concluída")).toBeInTheDocument();
    });

    it("ignora cliques repetidos no mesmo card, mas não em outro", async () => {
      const { promise, resolve } = respostaPendente<ResultadoAcao>();
      definirConclusao.mockReturnValueOnce(promise);
      render(<ListaAnotacoes filtros={SEM_FILTROS} primeiraPagina={{ anotacoes: criar(1, 2), total: 2 }} />);

      await userEvent.dblClick(caixa(1));
      await userEvent.click(caixa(2));
      resolve({});

      await screen.findByText("Anotação concluída");
      expect(definirConclusao.mock.calls).toEqual([["1", true], ["2", true]]);
      expect(caixa(1)).toBeChecked();
      expect(caixa(2)).toBeChecked();
    });

    it("não perde a mudança se a lista for relida antes de ela ser salva", async () => {
      const conclusao = respostaPendente<ResultadoAcao>();
      definirConclusao.mockReturnValueOnce(conclusao.promise);
      const { rerender } = render(<ListaAnotacoes filtros={SEM_FILTROS} primeiraPagina={{ anotacoes: criar(1, 2), total: 2 }} />);
      await userEvent.click(caixa(1));

      rerender(<ListaAnotacoes filtros={SEM_FILTROS} primeiraPagina={{ anotacoes: criar(1, 3), total: 3 }} />);
      expect(caixa(1)).not.toBeChecked();
      conclusao.resolve({});

      await waitFor(() => expect(caixa(1)).toBeChecked());
    });
  });

  describe("concluir com filtro", () => {
    const ATIVAS = { busca: "", situacao: "ativas" } as const;
    const total = (quantidade: string) => screen.getByText(quantidade, { selector: "p:not([role])" });

    it("a anotação só sai depois de salva, com o total e o foco na seguinte", async () => {
      const { promise, resolve } = respostaPendente<ResultadoAcao>();
      definirConclusao.mockReturnValueOnce(promise);
      render(<ListaAnotacoes filtros={ATIVAS} primeiraPagina={{ anotacoes: criar(1, 3), total: 3 }} />);

      await userEvent.click(caixa(2));
      expect(caixa(2)).toBeChecked();
      expect(titulos()).toHaveLength(3);
      resolve({});

      await waitFor(() => expect(titulos()).toEqual(["Nota 1", "Nota 3"]));
      expect(total("2 anotações")).toBeInTheDocument();
      expect(screen.getAllByRole("listitem")[1]).toHaveFocus();
      expect(await screen.findByText("Anotação concluída")).toBeInTheDocument();

      // A última passa o foco para a anterior; a única, para o total.
      await userEvent.click(caixa(3));
      await waitFor(() => expect(screen.getByRole("listitem")).toHaveFocus());
      await userEvent.click(caixa(1));
      await waitFor(() => expect(total("0 anotações")).toHaveFocus());
      expect(screen.getByRole("heading", { name: "Nenhuma anotação encontrada" })).toBeInTheDocument();
    });

    it("reabrir com Concluídas também tira da lista; com Todas, nada sai", async () => {
      const concluidas = criar(1, 2).map((a) => ({ ...a, concluida: true }));
      const primeiraPagina = { anotacoes: concluidas, total: 2 };
      const { rerender } = render(
        <ListaAnotacoes key="c" filtros={{ busca: "", situacao: "concluidas" }} primeiraPagina={primeiraPagina} />,
      );
      await userEvent.click(caixa(1));
      await waitFor(() => expect(titulos()).toEqual(["Nota 2"]));

      rerender(<ListaAnotacoes key="t" filtros={SEM_FILTROS} primeiraPagina={{ ...primeiraPagina }} />);
      await userEvent.click(caixa(1));
      expect(await screen.findByText("Anotação reaberta")).toBeInTheDocument();
      expect(titulos()).toHaveLength(2);
    });

    it("quando falha, a anotação continua na lista e o total não muda", async () => {
      definirConclusao.mockResolvedValueOnce({ erro: "Falhou" });
      render(<ListaAnotacoes filtros={ATIVAS} primeiraPagina={{ anotacoes: criar(1, 2), total: 2 }} />);
      await userEvent.click(caixa(1));
      expect(await screen.findByRole("alert")).toHaveTextContent("Falhou");
      expect(caixa(1)).not.toBeChecked();
      expect(total("2 anotações")).toBeInTheDocument();
    });

    it("não tira o foco de quem já está digitando uma busca", async () => {
      render(
        <>
          <form role="search">
            <input aria-label="Busca" />
          </form>
          <ListaAnotacoes filtros={ATIVAS} primeiraPagina={{ anotacoes: criar(1, 20), total: 25 }} />
        </>,
      );
      const { promise, resolve } = respostaPendente();
      carregarMais.mockReturnValue(promise);
      await userEvent.click(botao());
      await userEvent.type(screen.getByLabelText("Busca"), "a");
      resolve({ anotacoes: criar(21, 25), total: 25, isListaInteira: false });
      await waitFor(() => expect(titulos()).toHaveLength(25));
      expect(screen.getByLabelText("Busca")).toHaveFocus();
    });

    it("carregar mais continua do ponto certo depois que uma anotação saiu", async () => {
      carregarMais.mockResolvedValue({ anotacoes: criar(2, 25), total: 24, isListaInteira: false });
      render(<ListaAnotacoes filtros={ATIVAS} primeiraPagina={{ anotacoes: criar(1, 20), total: 25 }} />);
      await userEvent.click(caixa(1));
      await waitFor(() => expect(titulos()).toHaveLength(19));

      await userEvent.click(botao());

      await waitFor(() => expect(titulos()).toEqual(criar(2, 25).map((a) => a.titulo)));
      expect(carregarMais).toHaveBeenCalledWith(ATIVAS, { quantidade: 19, total: 24 });
      expect(screen.queryByRole("button", { name: "Carregar mais" })).not.toBeInTheDocument();
    });

    it.each([
      ["a continuação", { anotacoes: criar(21, 25), total: 25, isListaInteira: false }],
      ["a lista inteira", { anotacoes: criar(1, 25), total: 25, isListaInteira: true }],
      ["a lista inteira, já sem a anotação", { anotacoes: criar(2, 25), total: 24, isListaInteira: true }],
    ])("a que sai enquanto chega %s não volta nem é contada duas vezes", async (_caso, resposta) => {
      const { promise, resolve } = respostaPendente();
      carregarMais.mockReturnValue(promise);
      render(<ListaAnotacoes filtros={ATIVAS} primeiraPagina={{ anotacoes: criar(1, 20), total: 25 }} />);
      await userEvent.click(botao());
      await userEvent.click(caixa(1));
      await waitFor(() => expect(definirConclusao).toHaveBeenCalled());
      resolve(resposta);

      await waitFor(() => expect(titulos()).toEqual(criar(2, 25).map((a) => a.titulo)));
      expect(total("24 anotações")).toBeInTheDocument();
    });

    it("se todas as visíveis saem e há mais, traz as próximas em vez de dizer que não há nada", async () => {
      const { promise, resolve } = respostaPendente();
      carregarMais.mockReturnValue(promise);
      render(<ListaAnotacoes filtros={ATIVAS} primeiraPagina={{ anotacoes: criar(1, 1), total: 3 }} />);
      await userEvent.click(caixa(1));

      expect(await screen.findByRole("button", { name: "Carregando…" })).toBeInTheDocument();
      expect(screen.queryByRole("heading", { name: "Nenhuma anotação encontrada" })).not.toBeInTheDocument();
      expect(carregarMais).toHaveBeenCalledWith(ATIVAS, { quantidade: 0, total: 2 });
      resolve({ anotacoes: criar(2, 3), total: 2, isListaInteira: false });
      await waitFor(() => expect(titulos()).toEqual(["Nota 2", "Nota 3"]));
      expect(carregarMais).toHaveBeenCalledTimes(1);
    });

    it("se trazer as próximas falhar, avisa e deixa tentar de novo", async () => {
      carregarMais.mockResolvedValueOnce(null);
      carregarMais.mockResolvedValueOnce({ anotacoes: criar(2, 2), total: 1, isListaInteira: false });
      render(<ListaAnotacoes filtros={ATIVAS} primeiraPagina={{ anotacoes: criar(1, 1), total: 2 }} />);
      await userEvent.click(caixa(1));
      expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível carregar mais");
      await userEvent.click(await screen.findByRole("button", { name: "Carregar mais" }));
      await waitFor(() => expect(titulos()).toEqual(["Nota 2"]));
    });

    it("relê a lista guardada de antes de uma conclusão, e só ela", async () => {
      const guardada = { anotacoes: criar(1, 2), total: 2 };
      const { rerender } = render(<ListaAnotacoes key="1" filtros={ATIVAS} primeiraPagina={guardada} />);
      await userEvent.click(caixa(1));
      await waitFor(() => expect(titulos()).toHaveLength(1));

      rerender(<ListaAnotacoes key="2" filtros={SEM_FILTROS} primeiraPagina={{ anotacoes: criar(1, 2), total: 2 }} />);
      expect(refresh).not.toHaveBeenCalled();
      // Voltar no navegador: o Next reapresenta a lista que tinha guardado.
      rerender(<ListaAnotacoes key="3" filtros={ATIVAS} primeiraPagina={guardada} />);
      expect(refresh).toHaveBeenCalledTimes(1);
    });

    it("se a pessoa trocar de filtro antes de a conclusão ser salva, a lista nova é relida", async () => {
      const { promise, resolve } = respostaPendente<ResultadoAcao>();
      definirConclusao.mockReturnValueOnce(promise);
      const { rerender } = render(
        <ListaAnotacoes key="1" filtros={ATIVAS} primeiraPagina={{ anotacoes: criar(1, 2), total: 2 }} />,
      );
      await userEvent.click(caixa(1));
      rerender(<ListaAnotacoes key="2" filtros={SEM_FILTROS} primeiraPagina={{ anotacoes: criar(1, 2), total: 2 }} />);
      expect(refresh).not.toHaveBeenCalled();
      resolve({});
      await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    });
  });
});
