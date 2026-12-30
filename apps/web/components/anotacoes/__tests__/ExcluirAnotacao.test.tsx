// @vitest-environment jsdom
import { createEvent, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ResultadoAcao } from "@/lib/anotacoes/estado-formulario";

import { ExcluirAnotacao } from "../ExcluirAnotacao";

const excluir = vi.hoisted(() => vi.fn<(id: string) => Promise<ResultadoAcao>>());
vi.mock("@/lib/anotacoes/acoes", () => ({ excluirAnotacao: excluir }));

const dialogo = () => screen.queryByRole("dialog", { name: "Excluir anotação?" });
const clicar = (name: string) => userEvent.click(screen.getByRole("button", { name }));

beforeEach(() => {
  excluir.mockReset().mockResolvedValue({});
  // O jsdom não abre diálogos modais; o foco e o Esc de verdade são cobertos no E2E.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});

describe("ExcluirAnotacao", () => {
  it("só exclui depois de confirmar, e o diálogo diz qual é a anotação", async () => {
    render(<ExcluirAnotacao id="1" titulo="Compras" />);
    expect(dialogo()).not.toBeInTheDocument();

    await clicar("Excluir");
    expect(dialogo()).toHaveAccessibleDescription(/“Compras” vai sair do seu painel/);
    await clicar("Cancelar");
    expect(dialogo()).not.toBeInTheDocument();
    expect(excluir).not.toHaveBeenCalled();

    await clicar("Excluir");
    await clicar("Excluir anotação");
    expect(excluir).toHaveBeenCalledExactlyOnceWith("1");
  });

  it("enquanto exclui, ignora cliques repetidos e não deixa fechar", async () => {
    let responder: (resultado: ResultadoAcao) => void = () => {};
    excluir.mockReturnValue(new Promise((pronto) => (responder = pronto)));
    render(<ExcluirAnotacao id="1" titulo="Compras" />);
    await clicar("Excluir");
    await userEvent.dblClick(screen.getByRole("button", { name: "Excluir anotação" }));

    await clicar("Excluindo…");
    await clicar("Cancelar");
    const esc = createEvent("cancel", dialogo() as HTMLElement, { cancelable: true });
    fireEvent(dialogo() as HTMLElement, esc);

    expect(esc.defaultPrevented).toBe(true);
    expect(dialogo()).toBeInTheDocument();
    expect(excluir).toHaveBeenCalledTimes(1);
    responder({});
    await waitFor(() => expect(screen.getByRole("button", { name: "Excluir anotação" })).toBeInTheDocument());
  });

  it.each([
    ["a api recusa", () => Promise.resolve({ erro: "Esta anotação não foi encontrada." }), "Esta anotação não foi encontrada."],
    ["a rede cai", () => Promise.reject(new TypeError("Failed to fetch")), "Não foi possível excluir agora"],
  ])("quando %s, explica no diálogo e deixa tentar de novo", async (_caso, falha, mensagem) => {
    excluir.mockImplementationOnce(falha);
    render(<ExcluirAnotacao id="1" titulo="Compras" />);
    await clicar("Excluir");
    await clicar("Excluir anotação");
    expect(await screen.findByRole("alert")).toHaveTextContent(mensagem);
    expect(dialogo()).toBeInTheDocument();

    // O aviso aparece um instante antes de o botão deixar de dizer "Excluindo…".
    await userEvent.click(await screen.findByRole("button", { name: "Excluir anotação" }));
    await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
    expect(excluir).toHaveBeenCalledTimes(2);
  });
});
