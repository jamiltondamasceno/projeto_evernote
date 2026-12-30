// @vitest-environment jsdom
import type { AnotacaoResumida } from "@app/shared";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { MaisAnotacoes } from "@/lib/anotacoes/acoes";

import { ListaAnotacoes } from "../ListaAnotacoes";

// A ação roda no servidor: do ponto de vista da tela, é uma chamada de rede.
const carregarMais = vi.hoisted(() => vi.fn<() => Promise<MaisAnotacoes | null>>());
vi.mock("@/lib/anotacoes/acoes", () => ({ carregarMaisAnotacoes: carregarMais }));

const criar = (de: number, ate: number): AnotacaoResumida[] =>
  Array.from({ length: ate - de + 1 }, (_, i) => ({
    id: String(de + i),
    titulo: `Nota ${de + i}`,
    resumo: "",
    concluida: false,
    temImagem: false,
    criadoEm: "2026-01-01T12:00:00.000Z",
  }));
/** Resposta que só chega quando o teste chamar `resolve`. */
function respostaPendente() {
  let resolve: (mais: MaisAnotacoes) => void = () => {};
  const promise = new Promise<MaisAnotacoes>((pronto) => (resolve = pronto));
  return { promise, resolve };
}
const titulos = () => screen.getAllByRole("heading").map((h) => h.textContent);
const botao = () => screen.getByRole("button", { name: "Carregar mais" });

beforeEach(() => carregarMais.mockReset());

describe("ListaAnotacoes", () => {
  it("mostra título, resumo, data e o selo só nas concluídas", () => {
    const [primeira, segunda] = criar(1, 2) as [AnotacaoResumida, AnotacaoResumida];
    const primeiraPagina = { anotacoes: [{ ...primeira, resumo: "Começo do texto", concluida: true }, segunda], total: 2 };
    render(<ListaAnotacoes busca="" primeiraPagina={primeiraPagina} />);

    const [concluida, aberta] = screen.getAllByRole("listitem");
    expect(concluida).toHaveTextContent("Nota 1Começo do texto01/01/2026Concluída");
    expect(aberta).not.toHaveTextContent("Concluída");
    expect(screen.queryByRole("button", { name: "Carregar mais" })).not.toBeInTheDocument();
  });

  it("mostra a miniatura só em quem tem imagem, sem passar pelo otimizador", () => {
    const [primeira, segunda] = criar(1, 2) as [AnotacaoResumida, AnotacaoResumida];
    render(
      <ListaAnotacoes busca="" primeiraPagina={{ anotacoes: [{ ...primeira, temImagem: true }, segunda], total: 2 }} />,
    );
    const miniaturas = screen.getAllByRole("img");
    expect(miniaturas).toHaveLength(1);
    expect(miniaturas[0]).toHaveAttribute("src", "/anotacoes/1/imagem");
    expect(miniaturas[0]).not.toHaveAttribute("srcset");
  });

  it("mostra o total de resultados, e não só os carregados", () => {
    render(<ListaAnotacoes busca="" primeiraPagina={{ anotacoes: criar(1, 20), total: 45 }} />);
    expect(screen.getByText("45 anotações")).toBeInTheDocument();
  });

  it("diferencia painel vazio de busca sem resultado", () => {
    const { rerender } = render(<ListaAnotacoes busca="" primeiraPagina={{ anotacoes: [], total: 0 }} />);
    expect(screen.getByRole("heading", { name: "Crie sua primeira anotação" })).toBeInTheDocument();

    rerender(<ListaAnotacoes busca="xyz" primeiraPagina={{ anotacoes: [], total: 0 }} />);
    expect(screen.getByRole("heading", { name: "Nenhuma anotação encontrada" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Limpar busca" })).toHaveAttribute("href", "/anotacoes");
  });

  it("acrescenta a página seguinte sem repetir itens e leva o foco à primeira nova", async () => {
    carregarMais.mockResolvedValue({ anotacoes: criar(20, 25), total: 25, isListaInteira: false });
    render(<ListaAnotacoes busca="nota" primeiraPagina={{ anotacoes: criar(1, 20), total: 25 }} />);

    await userEvent.click(botao());

    await waitFor(() => expect(titulos()).toEqual(criar(1, 25).map((a) => a.titulo)));
    expect(carregarMais).toHaveBeenCalledWith({ busca: "nota", pagina: 2 }, 25);
    expect(screen.getAllByRole("listitem")[20]).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Carregar mais" })).not.toBeInTheDocument();
  });

  it("troca a lista toda quando ela mudou no servidor", async () => {
    carregarMais.mockResolvedValue({ anotacoes: criar(3, 42), total: 50, isListaInteira: true });
    render(<ListaAnotacoes busca="" primeiraPagina={{ anotacoes: criar(1, 20), total: 52 }} />);

    await userEvent.click(botao());

    await waitFor(() => expect(titulos()).toEqual(criar(3, 42).map((a) => a.titulo)));
    expect(screen.getByText("50 anotações")).toBeInTheDocument();
  });

  it("faz um só pedido em clique duplo", async () => {
    const { promise, resolve } = respostaPendente();
    carregarMais.mockReturnValue(promise);
    render(<ListaAnotacoes busca="" primeiraPagina={{ anotacoes: criar(1, 20), total: 60 }} />);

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
    render(<ListaAnotacoes busca="" primeiraPagina={{ anotacoes: criar(1, 20), total: 25 }} />);

    await userEvent.click(botao());
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível carregar mais anotações");
    expect(titulos()).toHaveLength(20);

    await userEvent.click(botao());
    await waitFor(() => expect(titulos()).toHaveLength(25));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("recomeça quando chega uma primeira página nova e descarta o pedido antigo", async () => {
    const { promise, resolve } = respostaPendente();
    carregarMais.mockReturnValue(promise);
    const { rerender } = render(<ListaAnotacoes busca="" primeiraPagina={{ anotacoes: criar(1, 20), total: 40 }} />);
    await userEvent.click(botao());

    rerender(<ListaAnotacoes busca="" primeiraPagina={{ anotacoes: criar(100, 119), total: 41 }} />);
    resolve({ anotacoes: criar(21, 40), total: 40, isListaInteira: false });

    expect(await screen.findByRole("button", { name: "Carregar mais" })).toBeInTheDocument();
    expect(titulos()).toEqual(criar(100, 119).map((a) => a.titulo));
  });
});
