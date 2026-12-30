// Página inicial pública. As telas de cada recurso entram depois, a partir das specs.
export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-4 p-6">
      <h1 className="text-3xl font-semibold">Projeto Evernote</h1>
      <p className="text-muted-foreground">Aplicação de anotações pessoais, inspirada no Evernote e com fins didáticos: cada pessoa cria sua conta, registra notas com imagem, marca como concluídas e pesquisa entre elas.</p>
    </main>
  );
}
