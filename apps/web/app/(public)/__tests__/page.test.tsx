// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import HomePage from "../page";

describe("HomePage", () => {
  it("mostra o título principal", () => {
    render(<HomePage />);
    expect(screen.getByRole("heading", { level: 1, name: "Seu segundo cérebro" })).toBeInTheDocument();
  });

  it.each([
    ["Entrar", "/entrar"],
    ["Faça login", "/entrar"],
    ["Cadastrar", "/cadastro"],
    ["Experimente grátis", "/cadastro"],
  ])("o link %s leva a %s", (nome, destino) => {
    render(<HomePage />);
    expect(screen.getByRole("link", { name: nome })).toHaveAttribute("href", destino);
  });

  it.each([
    "Modelos",
    "Cadernos",
    "Pesquisar",
    "Tarefas",
    "Calendário",
    "Web Clipper",
    "Organize tudo o que você faz",
    "Encontre o que você precisa rapidamente",
    "Colabore sem esforço",
    "Salve qualquer coisa, em qualquer formato",
  ])("apresenta %s", (titulo) => {
    render(<HomePage />);
    expect(screen.getByRole("heading", { name: titulo })).toBeInTheDocument();
  });

  it("avisa que o projeto é didático", () => {
    render(<HomePage />);
    expect(screen.getByText("Projeto didático, sem vínculo com o Evernote")).toBeInTheDocument();
  });
});
