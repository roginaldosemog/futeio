import Link from "next/link";
import type { ReactNode } from "react";

export interface AccessFrameProps {
  /** Private pages leave it out: PrivateWorkspace places the title below the navigation. */
  title?: string;
  description?: string;
  children: ReactNode;
  wide?: boolean;
}

export function AccessFrame({ title, description, children, wide = false }: AccessFrameProps) {
  return (
    <div className="flex min-h-svh flex-col">
      <a
        className="fixed top-4 left-6 z-10 -translate-y-24 rounded-lg bg-white px-4 py-3 font-semibold text-ink underline underline-offset-4 focus:translate-y-0"
        href="#conteudo"
      >
        Pular para o conteúdo
      </a>

      <header className="on-pitch bg-pitch text-white">
        <div className={`mx-auto w-full max-w-6xl px-6 sm:px-10 ${title ? "py-5" : "pt-4"}`}>
          {/* Private pages keep the name on the same edge as their content. */}
          <div className={title ? undefined : "mx-auto max-w-4xl"}>
            <Link
              className="font-display inline-block text-2xl"
              href="/"
              aria-label="Futeio — página inicial"
            >
              Futeio
            </Link>
          </div>
        </div>
      </header>

      <main
        className={`mx-auto w-full max-w-6xl flex-1 px-6 sm:px-10 ${title ? "py-12 sm:py-20" : "pb-16"}`}
        id="conteudo"
      >
        <div className={`mx-auto w-full ${wide ? "max-w-4xl" : "max-w-lg"}`}>
          {title ? (
            <h1 className="font-display text-3xl leading-tight text-balance sm:text-4xl">
              {title}
            </h1>
          ) : null}
          {description ? (
            <p className="mt-4 text-base leading-relaxed text-muted sm:text-lg">
              {description}
            </p>
          ) : null}
          <div className={title ? "mt-8" : undefined}>{children}</div>
        </div>
      </main>

      <footer className="mx-auto w-full max-w-6xl border-t border-line px-6 py-6 text-sm text-muted sm:px-10">
        Feito com a pelada da turma em mente.
      </footer>
    </div>
  );
}
