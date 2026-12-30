// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { EstadoAnotacao } from "@/lib/anotacoes/estado-formulario";

import { AnotacaoForm } from "../AnotacaoForm";

const acao = vi.fn<(formData: FormData) => Promise<EstadoAnotacao>>();
const revogar = vi.fn();
const foto = (nome = "foto.png", type = "image/png") => new File(["pixels"], nome, { type });
const imagem = () => screen.getByLabelText<HTMLInputElement>("Imagem (opcional)");
const titulo = () => screen.getByLabelText("Título");
const salvar = () => userEvent.click(screen.getByRole("button", { name: "Salvar" }));

beforeEach(() => {
  acao.mockReset().mockResolvedValue({});
  revogar.mockReset();
  // O jsdom não tem endereços temporários de arquivo.
  let ultima = 0;
  URL.createObjectURL = () => `blob:http://localhost/${++ultima}`;
  URL.revokeObjectURL = revogar;
});

describe("AnotacaoForm", () => {
  it("envia os campos preenchidos", async () => {
    render(<AnotacaoForm acao={acao} />);
    await userEvent.type(titulo(), "Compras");
    await userEvent.type(screen.getByLabelText("Descrição (opcional)"), "Leite{enter}Pão");
    await userEvent.click(screen.getByLabelText("Marcar como concluída"));
    await salvar();

    const enviado = acao.mock.calls[0]?.[0] as FormData;
    expect(enviado.get("titulo")).toBe("Compras");
    expect(String(enviado.get("descricao")).replaceAll("\r\n", "\n")).toBe("Leite\nPão");
    expect(enviado.get("concluida")).toBe("true");
    // Sem escolha não vai arquivo vazio. O envio da imagem é coberto no E2E: o jsdom não a põe no FormData.
    expect(enviado.has("imagem")).toBe(false);
  });

  it("sem título, aponta o campo e não envia", async () => {
    render(<AnotacaoForm acao={acao} />);
    await salvar();
    await waitFor(() => expect(titulo()).toHaveAccessibleDescription("Informe o título"));
    expect(titulo()).toHaveFocus();
    expect(acao).not.toHaveBeenCalled();
  });

  it("descrição longa demais é explicada, sem cortar o texto colado", async () => {
    render(<AnotacaoForm acao={acao} />);
    const descricao = screen.getByLabelText("Descrição (opcional)");
    fireEvent.change(titulo(), { target: { value: "x" } });
    fireEvent.change(descricao, { target: { value: "a".repeat(10_001) } });
    await salvar();
    await waitFor(() =>
      expect(descricao).toHaveAccessibleDescription("A descrição pode ter no máximo 10.000 caracteres"),
    );
    expect(descricao).toHaveValue("a".repeat(10_001));
  });

  it.each([
    ["a api recusa", () => Promise.resolve({ mensagem: "Não foi possível salvar agora." })],
    ["a rede cai", () => Promise.reject(new TypeError("Failed to fetch"))],
  ])("quando %s, avisa e mantém tudo o que foi preenchido", async (_caso, falha) => {
    acao.mockImplementation(falha);
    render(<AnotacaoForm acao={acao} />);
    await userEvent.type(titulo(), "Compras");
    await userEvent.click(screen.getByLabelText("Marcar como concluída"));
    await userEvent.upload(imagem(), foto());
    await salvar();

    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível salvar agora.");
    expect(titulo()).toHaveValue("Compras");
    expect(screen.getByLabelText("Marcar como concluída")).toBeChecked();
    expect(imagem().files?.[0]?.name).toBe("foto.png");
    expect(screen.getByRole("img", { name: "Prévia de foto.png" })).toBeInTheDocument();
  });

  it("faz um só envio em cliques repetidos", async () => {
    let responder: (estado: EstadoAnotacao) => void = () => {};
    acao.mockReturnValue(new Promise((pronto) => (responder = pronto)));
    render(<AnotacaoForm acao={acao} />);
    await userEvent.type(titulo(), "Compras");

    await userEvent.dblClick(screen.getByRole("button", { name: "Salvar" }));
    fireEvent.submit(titulo().closest("form") as HTMLFormElement);
    expect(screen.getByRole("button", { name: "Salvando…" })).toBeDisabled();
    responder({});

    expect(await screen.findByRole("button", { name: "Salvar" })).toBeEnabled();
    expect(acao).toHaveBeenCalledTimes(1);
  });

  describe("imagem", () => {
    it("mostra a prévia, e remover limpa o campo e libera o endereço temporário", async () => {
      render(<AnotacaoForm acao={acao} />);
      await userEvent.upload(imagem(), foto());
      expect(screen.getByRole("img", { name: "Prévia de foto.png" })).toHaveAttribute("src", "blob:http://localhost/1");

      await userEvent.click(screen.getByRole("button", { name: "Remover imagem" }));

      expect(screen.queryByRole("img")).not.toBeInTheDocument();
      expect(imagem().files).toHaveLength(0);
      expect(imagem()).toHaveFocus();
      expect(revogar.mock.calls).toEqual([["blob:http://localhost/1"]]);
    });

    it("libera o endereço da imagem anterior ao trocar, e o da última ao sair da tela", async () => {
      const { unmount } = render(<AnotacaoForm acao={acao} />);
      await userEvent.upload(imagem(), foto("a.png"));
      await userEvent.upload(imagem(), foto("b.png"));
      expect(revogar.mock.calls).toEqual([["blob:http://localhost/1"]]);
      unmount();
      expect(revogar.mock.calls).toEqual([["blob:http://localhost/1"], ["blob:http://localhost/2"]]);
    });

    it("arquivo de outro tipo mostra o erro na hora, sem prévia", async () => {
      render(<AnotacaoForm acao={acao} />);
      fireEvent.change(imagem(), { target: { files: [foto("a.gif", "image/gif")] } });
      expect(screen.getByRole("alert")).toHaveTextContent("Envie uma imagem JPG, PNG ou WebP");
      expect(imagem()).toBeInvalid();
      expect(screen.queryByRole("img")).not.toBeInTheDocument();
    });

    it("o erro da api some ao trocar a imagem e reaparece se a nova também for recusada", async () => {
      acao.mockImplementation(async () => ({ erros: { imagem: "Envie uma imagem JPG, PNG ou WebP" } }));
      render(<AnotacaoForm acao={acao} />);
      await userEvent.type(titulo(), "Compras");
      for (const nome of ["a.png", "b.png"]) {
        await userEvent.upload(imagem(), foto(nome));
        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
        await salvar();
        expect(await screen.findByRole("alert")).toHaveTextContent("Envie uma imagem JPG, PNG ou WebP");
      }
    });
  });

  describe("edição", () => {
    const anotacao = {
      id: "00000000-0000-7000-8000-000000000001",
      titulo: "Compras",
      descricao: "Leite\nPão",
      concluida: true,
      versaoImagem: "abc",
      criadoEm: "2026-01-01T12:00:00.000Z",
      atualizadoEm: "2026-01-01T12:00:00.000Z",
    };
    const enviado = () => acao.mock.calls.at(-1)?.[0] as FormData;
    const clicar = (name: string) => userEvent.click(screen.getByRole("button", { name }));

    it("abre preenchido, mostra a imagem salva e, sem mexer nela, não pede remoção", async () => {
      render(<AnotacaoForm acao={acao} anotacao={anotacao} />);
      expect(titulo()).toHaveValue("Compras");
      expect(screen.getByLabelText("Descrição (opcional)")).toHaveValue("Leite\nPão");
      expect(screen.getByLabelText("Marcar como concluída")).toBeChecked();
      expect(screen.getByRole("img", { name: "Imagem atual" })).toHaveAttribute(
        "src",
        `/anotacoes/${anotacao.id}/imagem?v=abc`,
      );
      expect(screen.getByRole("link", { name: "Cancelar" })).toHaveAttribute("href", `/anotacoes/${anotacao.id}`);

      await salvar();
      expect(enviado().get("titulo")).toBe("Compras");
      expect(enviado().has("removerImagem")).toBe(false);
    });

    it("remover a imagem salva só vale ao salvar e pode ser desfeito", async () => {
      render(<AnotacaoForm acao={acao} anotacao={anotacao} />);
      await clicar("Remover imagem");
      expect(screen.queryByRole("img")).not.toBeInTheDocument();
      expect(screen.getByText("A imagem atual será removida ao salvar.")).toBeInTheDocument();
      await clicar("Manter a imagem atual");
      expect(screen.getByRole("img", { name: "Imagem atual" })).toBeInTheDocument();

      await clicar("Remover imagem");
      await salvar();
      expect(enviado().get("removerImagem")).toBe("true");
    });

    it("escolher outra imagem cancela a remoção, e desistir dela volta à atual", async () => {
      render(<AnotacaoForm acao={acao} anotacao={anotacao} />);
      await clicar("Remover imagem");
      await userEvent.upload(imagem(), foto());
      expect(screen.getByRole("img", { name: "Prévia de foto.png" })).toBeInTheDocument();
      expect(screen.queryByText("A imagem atual será removida ao salvar.")).not.toBeInTheDocument();

      await clicar("Manter a imagem atual");
      expect(screen.getByRole("img", { name: "Imagem atual" })).toBeInTheDocument();
      expect(imagem().files).toHaveLength(0);
      await salvar();
      expect(enviado().has("removerImagem")).toBe(false);
    });

    it("se der erro, mantém o que foi mudado, inclusive o pedido de remoção", async () => {
      acao.mockResolvedValue({ mensagem: "Não foi possível salvar agora." });
      render(<AnotacaoForm acao={acao} anotacao={anotacao} />);
      await userEvent.clear(titulo());
      await userEvent.type(titulo(), "Feira");
      await clicar("Remover imagem");
      await salvar();
      expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível salvar agora.");
      expect(titulo()).toHaveValue("Feira");
      expect(screen.getByText("A imagem atual será removida ao salvar.")).toBeInTheDocument();
    });
  });
});
