"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { AccessError, logout, type SessionResponse } from "./access-client";
import { useSessionGate } from "./session-gate";

export const buttonClass =
  "inline-flex min-h-12 items-center justify-center rounded-xl bg-pitch px-5 py-3 font-semibold text-white transition-colors hover:bg-pitch-deep disabled:cursor-not-allowed disabled:bg-line disabled:text-muted motion-reduce:transition-none";
export const secondaryClass =
  "inline-flex min-h-12 items-center justify-center rounded-xl border border-edge px-5 py-3 font-semibold transition-colors hover:bg-tint disabled:cursor-not-allowed disabled:text-edge motion-reduce:transition-none";
export const inputClass =
  "mt-2 block min-h-12 w-full rounded-xl border border-edge bg-white px-4 py-3 text-base text-ink placeholder:text-muted";

export function denied(error: unknown) {
  return error instanceof AccessError && error.status === 401;
}

export function usePrivateError(...errors: unknown[]) {
  const client = useQueryClient();
  const router = useRouter();
  const expired = errors.some(denied);
  useEffect(() => {
    if (expired) {
      client.clear();
      router.replace("/entrar");
    }
  }, [expired, client, router]);
  return expired;
}

const destinations = [
  { href: "/jogadores", label: "Jogadores", adminOnly: false },
  { href: "/sortear", label: "Sortear", adminOnly: true },
  { href: "/sorteios", label: "Histórico", adminOnly: false },
];

function WorkspaceNavigation({ session }: { session: SessionResponse }) {
  const router = useRouter();
  const pathname = usePathname();
  const client = useQueryClient();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  async function exit() {
    setPending(true);
    setError(false);
    try {
      await logout();
      client.clear();
      router.replace("/entrar");
    } catch (failure) {
      if (denied(failure)) {
        client.clear();
        router.replace("/entrar");
      } else {
        setError(true);
        setPending(false);
      }
    }
  }
  return (
    <>
      <nav aria-label="Navegação da pelada" className="flex flex-wrap items-center gap-x-6">
        {destinations
          .filter((destination) => !destination.adminOnly || session.role === "ADMIN")
          .map(({ href, label }) => {
            const current = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                aria-current={current ? "page" : undefined}
                className="inline-flex min-h-12 items-center border-b-4 border-transparent pt-1 font-semibold text-chalk hover:text-white aria-[current=page]:border-bib aria-[current=page]:text-white"
              >
                {label}
              </Link>
            );
          })}
        <button
          type="button"
          className="ml-auto min-h-12 text-chalk underline underline-offset-4 disabled:cursor-wait"
          disabled={pending}
          onClick={exit}
        >
          {pending ? "Saindo..." : "Sair"}
        </button>
      </nav>
      {error ? (
        <p role="alert" className="py-3 text-sm font-semibold text-white">
          Não foi possível sair. Tente novamente.
        </p>
      ) : null}
    </>
  );
}

function WorkspaceSession({
  title,
  adminOnly,
  children,
}: {
  title: string;
  adminOnly: boolean;
  children: (session: SessionResponse) => ReactNode;
}) {
  const gate = useSessionGate({ adminOnly });
  return (
    <>
      {/* The space is reserved so the page does not move once the session is confirmed. */}
      {/* One pixel over the header, or a hairline shows between them at fractional zooms. */}
      <div className="bleed-pitch on-pitch -mt-px min-h-12">
        {gate.status === "granted" ? <WorkspaceNavigation session={gate.session} /> : null}
      </div>
      <h1 className="font-display mt-6 mb-4 sm:mt-8 sm:mb-5 text-3xl leading-tight text-balance sm:text-4xl">
        {title}
      </h1>
      {gate.status === "granted" ? (
        children(gate.session)
      ) : gate.status === "checking" ? (
        <p role="status">Verificando seu acesso...</p>
      ) : (
        <>
          <p role="alert" className="text-danger">
            Não foi possível verificar seu acesso.
          </p>
          <button className={`${secondaryClass} mt-5`} onClick={gate.retry}>
            Tentar novamente
          </button>
        </>
      )}
    </>
  );
}

export function PrivateWorkspace({
  title,
  children,
  adminOnly = false,
}: {
  title: string;
  children: (session: SessionResponse) => ReactNode;
  adminOnly?: boolean;
}) {  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: false, gcTime: 0, staleTime: 0, refetchOnWindowFocus: false },
          mutations: { retry: false, gcTime: 0 },
        },
      }),
  );
  useEffect(() => () => client.clear(), [client]);
  return (
    <QueryClientProvider client={client}>
      <WorkspaceSession title={title} adminOnly={adminOnly}>
        {children}
      </WorkspaceSession>
    </QueryClientProvider>
  );
}
