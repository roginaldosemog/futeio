"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { type SessionResponse } from "../access/access-client";
import {
  buttonClass,
  PrivateWorkspace,
  secondaryClass,
  usePrivateError,
} from "../access/private-workspace";
import { ListSkeleton } from "@/components/skeleton";
import { bibClass } from "./bibs";
import { listDraws } from "./draws-client";
import { formatRating, formatDate } from "@/lib/format";

function HistoryContent({ session }: { session: SessionResponse }) {
  const query = useQuery({
    queryKey: ["draws", session.groupId, session.identityId],
    queryFn: ({ signal }) => listDraws(signal),
  });
  const expired = usePrivateError(query.error);
  if (expired) return <p role="status">Verificando seu acesso...</p>;
  return (
    <div>
      {query.isPending ? (
        <ListSkeleton label="Carregando sorteios..." field={false} />
      ) : query.isError ? (
        <div>
          <p role="alert" className="text-danger">
            Não foi possível carregar os sorteios.
          </p>
          <button className={`${secondaryClass} mt-5`} onClick={() => void query.refetch()}>
            Tentar novamente
          </button>
        </div>
      ) : !query.data.length ? (
        <>
          <p className="leading-relaxed text-muted">
            Nenhum sorteio ainda. Os times ficam guardados aqui.
          </p>
          {session.role === "ADMIN" ? (
            <Link href="/sortear" className={`${buttonClass} mt-6`}>
              Sortear times
            </Link>
          ) : null}
        </>
      ) : (
        <ol
          aria-label="Sorteios registrados"
          className="divide-y divide-line border-y border-line"
        >
          {query.data.map((draw) => (
            <li key={draw.id} className="relative py-4 hover:bg-tint">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                {/* Only the title names the link; its area covers the whole row. */}
                <Link
                  href={`/sorteios/${draw.id}`}
                  className="font-semibold underline underline-offset-4 after:absolute after:inset-0"
                >
                  Times de {formatDate(draw.createdAt)}
                </Link>
                <p className="text-sm text-muted">
                  Diferença nas somas:{" "}
                  <strong className="tabular-nums">{formatRating(draw.spread)}</strong>
                </p>
              </div>
              <ul aria-label="Soma de cada time" className="mt-3 grid grid-cols-4 gap-1.5 sm:max-w-md">
                {draw.teams.map((team) => (
                  <li
                    key={team.number}
                    className={`flex items-baseline justify-between gap-1 rounded-lg px-2 py-1.5 text-sm ${bibClass(team.number)}`}
                  >
                    <span className="font-display">
                      <span className="sr-only">Time </span>
                      {team.number}
                    </span>{" "}
                    <span className="tabular-nums">{formatRating(team.total)}</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
export function DrawHistory() {
  return (
    <PrivateWorkspace
      title="Histórico de times"
      skeleton={<ListSkeleton label="Verificando seu acesso..." field={false} />}
    >
      {(session) => <HistoryContent session={session} />}
    </PrivateWorkspace>
  );
}
