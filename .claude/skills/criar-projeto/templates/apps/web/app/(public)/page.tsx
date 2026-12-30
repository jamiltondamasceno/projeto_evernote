// Página inicial pública. As telas de cada recurso entram depois, a partir das specs.
export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-4 p-6">
      <h1 className="text-3xl font-semibold">__PROJECT_TITLE__</h1>
      <p className="text-muted-foreground">__PROJECT_SUMMARY__</p>
    </main>
  );
}
