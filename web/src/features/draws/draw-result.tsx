"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { type SessionResponse } from "../access/access-client";
import { buttonClass, PrivateWorkspace, secondaryClass, usePrivateError } from "../access/private-workspace";
import { CopyIcon, SendIcon } from "@/components/icons";
import { TeamsSkeleton } from "@/components/skeleton";
import { formatRating, formatDate } from "@/lib/format";
import { bibClass } from "./bibs";
import { getDraw, type Draw } from "./draws-client";

export function drawText(draw: Draw) {
  return [
    `Futeio — ${formatDate(draw.createdAt)}`,
    ...draw.teams.map(
      (team) =>
        `\nTime ${team.number}\n${team.players.map((player) => player.name).join("\n")}\nSoma: ${formatRating(team.total)} · Média: ${formatRating(team.average)}`,
    ),
  ].join("\n");
}
/** Opens WhatsApp with the same text as "Copiar times"; the person picks the chat and sends it. */
export function whatsappUrl(draw: Draw) {
  return `https://wa.me/?text=${encodeURIComponent(drawText(draw))}`;
}

function TeamCard({ team, position }: { team: Draw["teams"][number]; position: number }) {
  return (
    <section
      className={`flex min-w-0 flex-col rounded-xl p-3 [--focus:currentColor] motion-safe:animate-line-up sm:p-5 ${bibClass(team.number)}`}
      style={{ animationDelay: `${position * 60}ms` }}
      aria-label={`Time ${team.number}`}
    >
      <h2 className="font-display flex items-baseline justify-between text-lg sm:text-2xl">
        Time <span className="text-4xl leading-none sm:text-6xl">{team.number}</span>
      </h2>
      <ol className="mt-2 flex-1 sm:mt-4">
        {team.players.map((player) => (
          <li key={player.id} className="flex items-baseline justify-between gap-2">
            <Link
              href={`/jogadores/${player.id}`}
              title={player.name}
              className="my-0.5 line-clamp-2 min-w-0 flex-1 leading-snug font-semibold underline-offset-4 [overflow-wrap:anywhere] hover:underline sm:my-1.5 sm:text-lg"
            >
              {player.name}
            </Link>
            <span className="shrink-0 text-sm tabular-nums">{formatRating(player.rating)}</span>
          </li>
        ))}
      </ol>
      <p className="mt-2 flex flex-wrap justify-between gap-x-2 border-t border-current pt-2 text-xs sm:mt-4 sm:pt-3 sm:text-sm">
        <span>
          Soma <strong className="tabular-nums">{formatRating(team.total)}</strong>
        </span>{" "}
        <span>
          Média <strong className="tabular-nums">{formatRating(team.average)}</strong>
        </span>
      </p>
    </section>
  );
}

function ResultContent({ id, session }: { id: string; session: SessionResponse }) {
  const query = useQuery({
    queryKey: ["draw", session.groupId, session.identityId, id],
    queryFn: ({ signal }) => getDraw(id, signal),
  });
  const [notice, setNotice] = useState<string>();
  const expired = usePrivateError(query.error);
  if (expired) return <p role="status">Verificando seu acesso...</p>;
  if (query.isPending) return <TeamsSkeleton label="Carregando os times..." />;
  if (query.isError)
    return (
      <div>
        <p role="alert" className="text-danger">
          Não foi possível abrir este sorteio. Ele pode não estar disponível no seu grupo.
        </p>
        <button className={`${secondaryClass} mt-5`} onClick={() => void query.refetch()}>
          Tentar novamente
        </button>
      </div>
    );
  const draw = query.data;
  async function copy() {
    try {
      await navigator.clipboard.writeText(drawText(draw));
      setNotice("Times copiados. Você pode compartilhar com a turma.");
    } catch {
      setNotice("Não foi possível copiar. Selecione os nomes e copie manualmente.");
    }
  }
  return (
    <div>
      <p className="text-muted">Sorteio de {formatDate(draw.createdAt)}</p>
      {/* Two by two even on phones, so one screenshot shows the four teams. */}
      <div className="-mx-3 mt-4 grid grid-cols-2 gap-2 sm:mx-0 sm:gap-4">
        {draw.teams.map((team, position) => (
          <TeamCard key={team.number} team={team} position={position} />
        ))}
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3">
        <a
          className={`${buttonClass} gap-2`}
          href={whatsappUrl(draw)}
          target="_blank"
          rel="noreferrer"
        >
          <SendIcon />
          Enviar no WhatsApp
        </a>
        <button className={`${secondaryClass} gap-2`} onClick={copy}>
          <CopyIcon />
          Copiar times
        </button>
        <Link
          href="/sorteios"
          className="inline-flex min-h-12 items-center font-semibold underline underline-offset-4"
        >
          Ver histórico
        </Link>
      </div>
      {notice ? (
        <p role="status" className="mt-4">
          {notice}
        </p>
      ) : null}
      <section className="mt-12 border-t border-line pt-8" aria-labelledby="balance-heading">
        <h2 id="balance-heading" className="font-display text-2xl">
          Como estes times foram montados
        </h2>
        <p className="mt-4 max-w-[65ch] leading-relaxed text-muted">
          O sorteio busca diminuir a diferença entre as somas das notas dos times. Neste resultado,
          a diferença entre a maior e a menor soma é{" "}
          <strong className="tabular-nums">{formatRating(draw.spread)}</strong>. O equilíbrio das
          notas ajuda na organização; o resultado em campo depende de quem joga.
        </p>
        <p className="mt-4 max-w-[65ch] text-sm leading-relaxed text-muted">
          As notas acima são as que valiam no momento do sorteio. Novas avaliações não alteram este
          registro. As notas são exibidas com duas casas decimais; os totais usam a precisão
          completa.
        </p>
        <details className="mt-5">
          <summary className="min-h-12 cursor-pointer py-3 font-semibold underline underline-offset-4">
            Detalhes de reprodução
          </summary>
          <dl className="mt-3 space-y-3 text-sm">
            <div>
              <dt className="font-semibold">Algoritmo</dt>
              <dd className="mt-1 break-all">{draw.algorithmVersion}</dd>
            </div>
            <div>
              <dt className="font-semibold">Cálculo das notas</dt>
              <dd className="mt-1 break-all">{draw.calculationVersion}</dd>
            </div>
            <div>
              <dt className="font-semibold">Semente</dt>
              <dd className="mt-1 break-all">{draw.seed}</dd>
            </div>
          </dl>
        </details>
      </section>
    </div>
  );
}
export function DrawResult({ id }: { id: string }) {
  return (
    <PrivateWorkspace
      title="Times sorteados"
      skeleton={<TeamsSkeleton label="Verificando seu acesso..." />}
    >
      {(session) => <ResultContent key={id} id={id} session={session} />}
    </PrivateWorkspace>
  );
}
