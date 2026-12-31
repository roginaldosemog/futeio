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
        <p role="status">Carregando sorteios...</p>
      ) : query.isError ? (
        <div>
          <p role="alert" className="text-[#8b3028]">
            Não foi possível carregar os sorteios.
          </p>
          <button className={`${secondaryClass} mt-5`} onClick={() => void query.refetch()}>
            Tentar novamente
          </button>
        </div>
      ) : !query.data.length ? (
        <>
          <p className="leading-relaxed text-[#3c5b4b]">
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
          className="divide-y divide-[#d6e2db] border-y border-[#d6e2db]"
        >
          {query.data.map((draw) => (
            <li key={draw.id}>
              <Link
                href={`/sorteios/${draw.id}`}
                className="flex min-h-16 flex-wrap items-center justify-between gap-4 rounded-lg py-4 hover:bg-[#edf3ef]"
              >
                <p className="font-semibold underline underline-offset-4">
                  Times de {formatDate(draw.createdAt)}
                </p>
                <p className="text-sm text-[#3c5b4b]">
                  Diferença nas somas:{" "}
                  <strong className="tabular-nums">{formatRating(draw.spread)}</strong>
                </p>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
export function DrawHistory() {
  return (
    <PrivateWorkspace title="Histórico de times">
      {(session) => <HistoryContent session={session} />}
    </PrivateWorkspace>
  );
}
