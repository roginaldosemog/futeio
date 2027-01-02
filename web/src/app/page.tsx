import Link from "next/link";
import { bibClass } from "@/features/draws/bibs";

export default function HomePage() {
  return (
    <div className="on-pitch flex min-h-svh flex-col bg-pitch text-white">
      <a
        className="fixed left-6 top-4 z-10 -translate-y-24 rounded-lg bg-white px-4 py-3 font-semibold text-ink underline underline-offset-4 focus:translate-y-0"
        href="#conteudo"
      >
        Pular para o conteúdo
      </a>

      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-5 px-6 py-5 sm:px-10">
        <p className="font-display text-2xl">Futeio</p>
        <Link
          className="inline-flex min-h-12 items-center rounded-xl border border-chalk px-5 py-3 font-semibold pressable hover:bg-pitch-deep"
          href="/entrar"
        >
          Entrar
        </Link>
      </header>

      <main
        className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center gap-10 px-6 py-12 sm:px-10 sm:py-24 lg:flex-row lg:items-center lg:justify-between"
        id="conteudo"
      >
        <div>
          <h1 className="font-display text-4xl leading-[1.05] sm:text-5xl lg:text-[3.25rem]">
            <span className="block">A turma se reúne.</span>{" "}
            <span className="block">Os times se equilibram.</span>
          </h1>
          <p className="mt-7 max-w-[52ch] text-lg leading-relaxed text-chalk sm:text-xl">
            Avalie quem joga com você, atualize seu perfil e acompanhe os times da próxima pelada. O
            Futeio reúne as notas da turma para ajudar no sorteio.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-5">
            <Link
              href="/jogadores"
              className="inline-flex min-h-12 items-center rounded-xl bg-bib px-6 py-3 font-semibold text-ink pressable hover:bg-white"
            >
              Acessar a pelada
            </Link>
            <Link
              href="/entrar"
              className="inline-flex min-h-12 items-center font-semibold underline underline-offset-4"
            >
              Sou administrador
            </Link>
          </div>
          <p className="mt-6 max-w-[60ch] text-sm leading-relaxed text-chalk">
            É jogador e ainda não entrou? Abra o link pessoal enviado pelo administrador. Os perfis e
            as avaliações ficam dentro do grupo.
          </p>
        </div>
        {/* The four bibs of the draw, as the teams page shows them. */}
        <div aria-hidden="true" className="order-first grid w-full max-w-xs shrink-0 grid-cols-4 gap-2 font-display lg:order-none lg:w-auto lg:max-w-none lg:grid-cols-2 lg:gap-3">
          {[1, 2, 3, 4].map((team) => (
            <span
              key={team}
              className={`flex aspect-[4/5] items-center justify-center rounded-xl text-4xl lg:w-36 lg:text-8xl ${bibClass(team)}`}
            >
              {team}
            </span>
          ))}
        </div>
      </main>

      <footer className="mx-auto w-full max-w-6xl px-6 py-6 text-sm text-chalk sm:px-10">
        Feito com a pelada da turma em mente.
      </footer>
    </div>
  );
}
