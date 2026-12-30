import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "Projeto Evernote",
  description: "Aplicação de anotações pessoais, inspirada no Evernote e com fins didáticos: cada pessoa cria sua conta, registra notas com imagem, marca como concluídas e pesquisa entre elas.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
