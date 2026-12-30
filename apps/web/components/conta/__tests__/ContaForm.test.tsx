// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { EstadoFormulario } from "@/lib/auth/estado-formulario";

import { ContaForm } from "../ContaForm";

describe("ContaForm", () => {
  it("no login pede só e-mail e senha; no cadastro, também o nome", () => {
    const { unmount } = render(<ContaForm acao={vi.fn()} textoBotao="Entrar" />);
    expect(screen.queryByLabelText("Nome")).not.toBeInTheDocument();
    unmount();

    render(<ContaForm acao={vi.fn()} textoBotao="Cadastrar" isCadastro />);
    expect(screen.getByLabelText("Nome")).toBeInTheDocument();
  });

  it("mostra a mensagem geral e mantém o e-mail digitado", async () => {
    const acao = async (_: EstadoFormulario, dados: FormData): Promise<EstadoFormulario> => ({
      mensagem: "E-mail ou senha inválidos",
      valores: { email: String(dados.get("email")) },
    });
    render(<ContaForm acao={acao} textoBotao="Entrar" />);

    await userEvent.type(screen.getByLabelText("E-mail"), "ana@exemplo.com");
    await userEvent.type(screen.getByLabelText("Senha"), "senha-errada");
    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("E-mail ou senha inválidos");
    expect(screen.getByLabelText("E-mail")).toHaveValue("ana@exemplo.com");
    expect(screen.getByLabelText("Senha")).toHaveValue("");
  });

  it("liga o erro ao campo e leva o foco até ele", async () => {
    const acao = async (): Promise<EstadoFormulario> => ({ erros: { senha: "Informe sua senha" } });
    render(<ContaForm acao={acao} textoBotao="Entrar" />);

    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));

    const senha = await screen.findByLabelText("Senha");
    expect(senha).toHaveAccessibleDescription("Informe sua senha");
    expect(senha).toBeInvalid();
    expect(senha).toHaveFocus();
  });
});
