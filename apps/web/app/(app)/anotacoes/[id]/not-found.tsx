import { BotaoLink } from "@/components/inicial/BotaoLink";
import { MolduraPainel } from "@/components/painel/MolduraPainel";

/** Não diz se a anotação nunca existiu, foi excluída ou é de outra pessoa. */
export default function AnotacaoNaoEncontrada() {
  return (
    <MolduraPainel>
      <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-3 rounded-xl bg-cream px-4 py-14 text-center">
        <p className="text-sm font-semibold text-foreground/75">Erro 404</p>
        <h1 className="text-3xl font-semibold tracking-tighter">Anotação não encontrada</h1>
        <p className="max-w-md">Ela pode ter sido excluída, ou o endereço está errado.</p>
        <BotaoLink href="/anotacoes" className="mt-2">
          Ver minhas anotações
        </BotaoLink>
      </div>
    </MolduraPainel>
  );
}
