type AvisoPainelProps = {
  titulo: string;
  texto: React.ReactNode;
  /** Link ou botão com a saída para a situação. */
  acao: React.ReactNode;
  isErro?: boolean;
};

/** Ocupa o lugar da lista quando não há o que listar. */
export function AvisoPainel({ titulo, texto, acao, isErro = false }: AvisoPainelProps) {
  return (
    <div
      role={isErro ? "alert" : undefined}
      className="mt-6 flex flex-col items-center gap-3 rounded-xl bg-cream px-4 py-14 text-center"
    >
      <h2 className="text-2xl font-semibold tracking-tight">{titulo}</h2>
      <p className="max-w-md wrap-anywhere">{texto}</p>
      <div className="mt-2">{acao}</div>
    </div>
  );
}
