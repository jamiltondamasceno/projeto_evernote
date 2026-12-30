import type { Destaque } from "@app/shared";

/** Texto com as partes encontradas pela busca marcadas. */
export function TextoDestacado({ texto, destaques }: { texto: string; destaques: Destaque[] }) {
  return (
    <>
      {destaques.map(({ inicio, fim }, i) => [
        texto.slice(destaques[i - 1]?.fim ?? 0, inicio),
        <mark key={inicio} className="rounded-xs bg-brand/30 text-foreground">
          {texto.slice(inicio, fim)}
        </mark>,
      ])}
      {texto.slice(destaques.at(-1)?.fim ?? 0)}
    </>
  );
}
