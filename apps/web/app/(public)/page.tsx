import { Cabecalho } from "@/components/inicial/Cabecalho";
import { Destaque } from "@/components/inicial/Destaque";
import { Recursos } from "@/components/inicial/Recursos";
import { Rodape } from "@/components/inicial/Rodape";
import { Vantagens } from "@/components/inicial/Vantagens";

export default function HomePage() {
  return (
    <>
      <Cabecalho />
      <main className="flex-1">
        <Destaque />
        <Vantagens />
        <Recursos />
      </main>
      <Rodape />
    </>
  );
}
