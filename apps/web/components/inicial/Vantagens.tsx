import Image from "next/image";

const VANTAGENS = [
  { icone: "template", titulo: "Modelos", texto: "Avance mais rápido com estruturas de notas prontas para usar." },
  { icone: "notebook", titulo: "Cadernos", texto: "Guarde cada ideia no lugar a que ela pertence." },
  { icone: "search-yellow", titulo: "Pesquisar", texto: "Encontre em segundos exatamente o que você procura." },
  { icone: "check", titulo: "Tarefas", texto: "Acompanhe o que falta fazer e mantenha tudo em movimento." },
  { icone: "calendar", titulo: "Calendário", texto: "Conecte sua agenda às suas notas e chegue preparado." },
  { icone: "web-clipper", titulo: "Web Clipper", texto: "Salve páginas da web e consulte quando quiser." },
];

export function Vantagens() {
  return (
    <section className="bg-cream px-4 py-16 sm:px-6 sm:py-24">
      <h2 className="mx-auto max-w-3xl text-center text-4xl font-semibold tracking-tighter text-balance sm:text-5xl">
        Aproveite ao máximo suas ideias — e seu tempo
      </h2>
      <ul className="mx-auto mt-12 grid max-w-6xl gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
        {VANTAGENS.map(({ icone, titulo, texto }) => (
          <li key={icone} className="rounded-xl bg-background p-8">
            <Image src={`/images/icon-${icone}.svg`} alt="" width={48} height={48} className="size-12" />
            <h3 className="mt-8 text-xl font-semibold">{titulo}</h3>
            <p className="mt-2 text-foreground/75">{texto}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
