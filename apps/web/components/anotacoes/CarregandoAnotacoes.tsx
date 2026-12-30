import { ESTILO_GRADE } from "./estilo-grade";

const CARTOES = [1, 2, 3, 4, 5, 6];

export function CarregandoAnotacoes() {
  return (
    <div role="status" className="animate-pulse motion-reduce:animate-none">
      <span className="sr-only">Carregando anotações…</span>
      <div className="mt-6 h-5 w-28 rounded bg-foreground/10" />
      <div className={ESTILO_GRADE}>
        {CARTOES.map((cartao) => (
          <div key={cartao} className="h-36 rounded-xl bg-foreground/5" />
        ))}
      </div>
    </div>
  );
}
