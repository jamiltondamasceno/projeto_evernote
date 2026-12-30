// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { BuscaForm } from "../BuscaForm";

const campo = () => screen.getByLabelText<HTMLInputElement>("Buscar pelo título");

describe("BuscaForm", () => {
  it("não apaga o que a pessoa digitou antes de a página terminar de carregar", () => {
    const container = document.body.appendChild(document.createElement("div"));
    container.innerHTML = renderToString(<BuscaForm />);
    campo().value = "reunião";

    render(<BuscaForm />, { container, hydrate: true });

    expect(campo()).toHaveValue("reunião");
  });

  it("acompanha a busca do endereço quando ela muda", () => {
    const { rerender } = render(<BuscaForm busca="reunião" />);
    campo().value = "outra coisa";

    rerender(<BuscaForm busca="" />);

    expect(campo()).toHaveValue("");
  });
});
