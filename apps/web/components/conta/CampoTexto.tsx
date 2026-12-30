import { useId } from "react";

import { ESTILO_CAMPO } from "@/components/estilo-campo";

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
        className={ESTILO_CAMPO}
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
