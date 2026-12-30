import Image from "next/image";

const RECURSOS = [
  {
    imagem: "organize",
    altura: 991,
    alt: "Lista de cadernos ao lado de tarefas e etiquetas",
    titulo: "Organize tudo o que você faz",
    texto: "Reúna notas, tarefas e etiquetas em uma estrutura simples, que se adapta ao seu jeito de trabalhar.",
  },
  {
    imagem: "search",
    altura: 991,
    alt: "Busca por “Lisbon” com notas de viagem nos resultados",
    titulo: "Encontre o que você precisa rapidamente",
    texto: "Digite uma palavra e chegue à nota certa, sem lembrar onde ela foi guardada.",
  },
  {
    imagem: "share",
    altura: 1008,
    alt: "Nota de reunião editada por várias pessoas ao mesmo tempo",
    titulo: "Colabore sem esforço",
    texto: "Edite em equipe, deixe comentários e distribua tarefas para que todos saibam o próximo passo.",
  },
  {
    imagem: "capture",
    altura: 991,
    alt: "Receita de um livro transcrita em uma nota, junto de uma página da web salva",
    titulo: "Salve qualquer coisa, em qualquer formato",
    texto: "Textos, imagens, áudios e documentos ficam juntos, prontos para quando você precisar.",
  },
];

export function Recursos() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-16 sm:gap-10 sm:px-6 sm:py-24">
      {RECURSOS.map(({ imagem, altura, alt, titulo, texto }) => (
        <section
          key={imagem}
          className="group grid items-center gap-8 rounded-2xl bg-cream p-6 sm:p-10 md:grid-cols-2 md:gap-12 lg:p-16"
        >
          <div className="md:group-even:order-last">
            <h2 className="text-4xl font-semibold tracking-tighter text-balance lg:text-5xl">{titulo}</h2>
            <p className="mt-5 text-lg text-pretty">{texto}</p>
          </div>
          <Image
            src={`/images/feature-${imagem}.png`}
            alt={alt}
            width={1120}
            height={altura}
            sizes="(min-width: 768px) 500px, 100vw"
            className="h-auto w-full"
          />
        </section>
      ))}
    </div>
  );
}
