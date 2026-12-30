import { useId } from "react";

type CampoTextoProps = React.ComponentProps<"input"> & {
  name: string;
  rotulo: string;
  erro?: string;
};

export function CampoTexto({ rotulo, erro, name, ...props }: CampoTextoProps) {
  // Id único por instância: ao navegar, o Next mantém a tela anterior oculta no
  // documento, e um id fixo ligaria o rótulo ao campo da tela errada.
  const id = useId();
  const idErro = `${id}-erro`;
  return (
    <div>
      <label htmlFor={id} className="text-sm font-semibold">
        {rotulo}
      </label>
      <input
        id={id}
        name={name}
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro ? idErro : undefined}
        className="mt-1.5 w-full rounded-md border border-foreground/50 bg-background px-3 py-2.5 text-base outline-offset-2 focus-visible:outline-2 focus-visible:outline-foreground aria-invalid:border-destructive"
        {...props}
      />
      {erro && (
        <p id={idErro} className="mt-1.5 text-sm text-destructive">
          {erro}
        </p>
      )}
    </div>
  );
}
