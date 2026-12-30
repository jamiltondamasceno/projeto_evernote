// @vitest-environment jsdom
import type { FiltrosAnotacoes } from "@app/shared";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CamposFiltro } from "../FiltrosPainel";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", async (importar) => ({ ...(await importar<object>()), useRouter: () => router }));
// O link do Next precisa do roteador dele; aqui interessa o que o componente pede ao navegar.
vi.mock("next/link", () => ({
  default: ({
    onNavigate,
    scroll: _scroll,
    ...props
  }: React.ComponentProps<"a"> & { scroll: boolean; onNavigate: (evento: { preventDefault: () => void }) => void }) => (
    <a
      {...props}
      onClick={(evento) => {
        evento.preventDefault();
        onNavigate({ preventDefault: () => undefined });
      }}
    />
  ),
}));

const campo = () => screen.getByLabelText<HTMLInputElement>("Buscar nas anotações");
const digitar = (valor: string) => fireEvent.change(campo(), { target: { value: valor } });
const esperar = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const tela = (filtros: Partial<FiltrosAnotacoes> = {}) => (
  <>
    <CamposFiltro filtros={{ busca: "", situacao: "todas", ...filtros }} />
    <button type="button">Fora</button>
  </>
);

beforeEach(() => {
  vi.useFakeTimers();
  router.push.mockReset();
  router.replace.mockReset();
});
afterEach(() => vi.useRealTimers());

describe("busca", () => {
  it("espera 300 ms sem digitar e faz uma busca só, sem criar entrada no histórico", () => {
    render(tela({ situacao: "ativas" }));
    digitar("r");
    esperar(299);
    digitar("re ");
    esperar(299);
    expect(router.replace).not.toHaveBeenCalled();
    esperar(1);
    expect(router.replace.mock.calls).toEqual([["/anotacoes?busca=re&situacao=ativas", { scroll: false }]]);
    expect(router.push).not.toHaveBeenCalled();
    expect(campo()).toHaveValue("re ");
  });

  it("Enter busca na hora, uma vez só", () => {
    render(tela());
    digitar("reunião");
    fireEvent.submit(screen.getByRole("search"));
    expect(router.replace).toHaveBeenCalledTimes(1);
    esperar(1_000);
    fireEvent.submit(screen.getByRole("search"));
    expect(router.replace).toHaveBeenCalledTimes(1);
  });

  it("não busca de novo quando a pessoa desfaz a mudança ou só acrescenta espaço", () => {
    render(tela({ busca: "re" }));
    digitar("reu");
    esperar(100);
    digitar("re ");
    esperar(1_000);
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("limpar esvazia o campo, busca na hora e devolve o foco a ele", () => {
    render(tela({ busca: "reunião", situacao: "ativas" }));
    fireEvent.click(screen.getByRole("button", { name: "Limpar busca" }));
    expect(campo()).toHaveValue("");
    expect(campo()).toHaveFocus();
    expect(router.replace.mock.calls).toEqual([["/anotacoes?situacao=ativas", { scroll: false }]]);
  });

  it("a chegada de uma busca antiga não apaga as letras digitadas depois", () => {
    const { rerender } = render(tela());
    digitar("re");
    esperar(300);
    digitar("reu");
    rerender(tela({ busca: "re" }));
    expect(campo()).toHaveValue("reu");

    esperar(300);
    expect(router.replace).toHaveBeenLastCalledWith("/anotacoes?busca=reu", { scroll: false });
    digitar("reun");
    rerender(tela({ busca: "reu" }));
    expect(campo()).toHaveValue("reun");
  });

  it("ao voltar no navegador, o campo acompanha o endereço e a busca pendente é esquecida", () => {
    const { rerender } = render(tela({ busca: "reunião" }));
    digitar("outra");
    fireEvent.popState(window);
    rerender(tela({ busca: "café" }));
    expect(campo()).toHaveValue("café");
    esperar(1_000);
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("sair da tela com a espera em andamento não busca mais", () => {
    const { unmount } = render(tela());
    digitar("re");
    unmount();
    esperar(1_000);
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("um clique fora faz a busca pendente antes, para não desfazer depois a ida a outra tela", () => {
    render(tela());
    digitar("re");
    fireEvent.click(screen.getByRole("button", { name: "Fora" }));
    expect(router.replace).toHaveBeenCalledTimes(1);
    esperar(1_000);
    fireEvent.click(screen.getByRole("button", { name: "Fora" }));
    expect(router.replace).toHaveBeenCalledTimes(1);
  });
});

describe("antes de a página terminar de carregar", () => {
  it("mantém o que a pessoa digitou e busca", () => {
    const container = document.body.appendChild(document.createElement("div"));
    container.innerHTML = renderToString(<CamposFiltro />);
    campo().value = "reunião";

    render(<CamposFiltro />, { container, hydrate: true });

    expect(campo()).toHaveValue("reunião");
    esperar(300);
    expect(router.replace).toHaveBeenCalledWith("/anotacoes?busca=reuni%C3%A3o", { scroll: false });
  });

  it("o formulário envia a busca e a situação sozinho", () => {
    render(tela({ busca: "pão", situacao: "ativas" }));
    const formulario = screen.getByRole<HTMLFormElement>("search");
    expect(formulario).toHaveAttribute("action", "/anotacoes");
    expect(Object.fromEntries(new FormData(formulario))).toEqual({ busca: "pão", situacao: "ativas" });
  });
});

describe("situação", () => {
  const opcao = (name: string) => screen.getByRole("link", { name });

  it("indica a atual, e cada opção mantém a busca", () => {
    render(tela({ busca: "pão", situacao: "ativas" }));
    expect(screen.getAllByRole("link").map((l) => [l.textContent, l.getAttribute("aria-current")])).toEqual([
      ["Todas", null],
      ["Ativas", "true"],
      ["Concluídas", null],
    ]);
    expect(opcao("Todas")).toHaveAttribute("href", "/anotacoes?busca=p%C3%A3o");
    expect(opcao("Concluídas")).toHaveAttribute("href", "/anotacoes?busca=p%C3%A3o&situacao=concluidas");
  });

  it("leva junto o que foi digitado e ainda não buscado, e a digitação seguinte leva o filtro", () => {
    render(tela());
    digitar("re");
    fireEvent.click(opcao("Ativas"));
    expect(router.push.mock.calls).toEqual([["/anotacoes?busca=re&situacao=ativas", { scroll: false }]]);
    esperar(1_000);
    expect(router.replace).not.toHaveBeenCalled();

    // O endereço ainda não mudou.
    digitar("reu");
    esperar(300);
    expect(router.replace.mock.calls).toEqual([["/anotacoes?busca=reu&situacao=ativas", { scroll: false }]]);
  });

  it("com situação inválida no endereço, nenhuma é a atual e todas funcionam", () => {
    render(<CamposFiltro filtros={{ busca: "", situacao: "todas" }} erros={{ situacao: "inválida" }} />);
    for (const link of screen.getAllByRole("link")) expect(link).not.toHaveAttribute("aria-current");
    fireEvent.click(opcao("Todas"));
    expect(router.push).toHaveBeenCalledWith("/anotacoes", { scroll: false });
  });
});
