"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { ListSkeleton } from "@/components/skeleton";
import { AccessError } from "@/lib/api-client";
import { type SessionResponse } from "../access/access-client";
import {
  buttonClass,
  PrivateWorkspace,
  secondaryClass,
  usePrivateError,
} from "../access/private-workspace";
import { PlayerListToolbar, usePlayerListView } from "../players/player-list-view";
import { listPlayers } from "../players/players-client";
import { formatRating } from "@/lib/format";
import { writeFailure } from "@/lib/write-outcome";
import { createDraw } from "./draws-client";

const DRAW_SIZE = 20;
const TEAM_SIZE = 5;
const linkClass = "inline-flex min-h-12 items-center font-semibold underline underline-offset-4";

/**
 * Creating a draw is not idempotent, so the form has one way forward from
 * each phase (catalog: docs/web-estados.md):
 *
 * - `selecting` / `rejected`: the selection may change and be submitted.
 * - `submitting`: one request in flight.
 * - `created`: recorded. The form stays closed while the result opens, so a
 *   second click cannot record a second draw.
 * - `uncertain`: it may have been recorded. Closed until the history is checked.
 */
type DrawCreationPhase = "selecting" | "submitting" | "created" | "rejected" | "uncertain";

/** One mark per place, in groups of a team. The count beside it says the same in text. */
function Places({ taken }: { taken: number }) {
  return (
    <div aria-hidden="true" className="mb-3 flex gap-3">
      {Array.from({ length: DRAW_SIZE / TEAM_SIZE }, (_, team) => (
        <div key={team} className="flex flex-1 gap-1">
          {Array.from({ length: TEAM_SIZE }, (_, place) => (
            <span
              key={place}
              className={`h-2 flex-1 rounded-full transition-colors motion-reduce:transition-none ${team * TEAM_SIZE + place < taken ? "bg-pitch" : "bg-line"}`}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

function DrawCreationContent({ session }: { session: SessionResponse }) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [onlySelected, setOnlySelected] = useState(false);
  const [added, setAdded] = useState<string>();
  const lock = useRef(false);
  const roster = useQuery({
    queryKey: ["roster", session.groupId, session.identityId],
    queryFn: ({ signal }) => listPlayers(signal),
  });
  const players = roster.data ?? [];
  const view = usePlayerListView(
    onlySelected ? players.filter((player) => selected.has(player.id)) : players,
  );
  const creation = useMutation({
    mutationFn: createDraw,
    onSuccess: (draw) => router.push(`/sorteios/${draw.id}`),
  });
  const phase: DrawCreationPhase = creation.isPending
    ? "submitting"
    : creation.isSuccess
      ? "created"
      : creation.isError
        ? writeFailure(creation.error)
        : "selecting";
  const open = phase === "selecting" || phase === "rejected";
  const full = selected.size === DRAW_SIZE;
  const editable = phase !== "submitting" && phase !== "created";
  const expired = usePrivateError(roster.error, creation.error);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (selected.size !== DRAW_SIZE || lock.current || !open) return;
    lock.current = true;
    try {
      await creation.mutateAsync([...selected]);
    } catch (error) {
      // Present a safe error without retrying the draw. Only a refused request
      // reopens the form; a recorded or uncertain draw keeps it locked.
      if (writeFailure(error) === "rejected") lock.current = false;
    }
  }
  function toggle(id: string) {
    setAdded(undefined);
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else if (next.size < DRAW_SIZE) next.add(id);
      return next;
    });
  }
  function addFirstMatch() {
    const match = view.visible.find((player) => !selected.has(player.id));
    if (!view.search.trim() || !match || full || !editable) return;
    toggle(match.id);
    setAdded(match.name);
    view.setSearch("");
  }
  if (expired) return <p role="status">Verificando seu acesso...</p>;
  if (roster.isPending) return <ListSkeleton label="Carregando jogadores..." />;
  if (roster.isError)
    return (
      <div>
        <p role="alert" className="text-danger">
          Não foi possível carregar os jogadores.
        </p>
        <button className={`${secondaryClass} mt-5`} onClick={() => void roster.refetch()}>
          Tentar novamente
        </button>
      </div>
    );
  const missing = DRAW_SIZE - players.length;
  if (missing > 0)
    return (
      <div>
        <p className="max-w-[65ch] leading-relaxed">
          O sorteio monta quatro times de cinco.{" "}
          {missing === 1 ? "Falta 1 jogador" : `Faltam ${missing} jogadores`} no cadastro para
          chegar a {DRAW_SIZE}.
        </p>
        <Link href="/jogadores" className={`${buttonClass} mt-6`}>
          Cadastrar jogadores
        </Link>
      </div>
    );
  return (
    <form onSubmit={submit} aria-busy={phase === "submitting"} data-state={phase}>
      <p className="mb-5 max-w-[65ch] leading-relaxed text-muted">
        Marque os {DRAW_SIZE} jogadores de linha. Os goleiros ficam de fora.
      </p>
      <PlayerListToolbar
        search={view.search}
        onSearch={view.setSearch}
        sort={view.sort}
        onSort={view.setSort}
        onEnter={addFirstMatch}
        hint={added ? `${added} vai jogar.` : "Digite um nome e tecle Enter para marcar."}
      />
      <div className="mt-2 flex flex-wrap items-center gap-x-6">
        <label className="inline-flex min-h-12 cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            className="size-5 shrink-0 accent-pitch"
            checked={onlySelected}
            onChange={(event) => setOnlySelected(event.target.checked)}
          />
          Ver só os marcados
        </label>
        {players.length === DRAW_SIZE && !full ? (
          <button
            type="button"
            className={linkClass}
            disabled={!editable}
            onClick={() => setSelected(new Set(players.map((player) => player.id)))}
          >
            Marcar todos
          </button>
        ) : null}
        {selected.size ? (
          <button
            type="button"
            className={linkClass}
            disabled={!editable}
            onClick={() => {
              setSelected(new Set());
              setAdded(undefined);
            }}
          >
            Limpar seleção
          </button>
        ) : null}
      </div>
      <fieldset disabled={!editable} className="mt-1 border-t border-edge">
        <legend className="sr-only">Quem vai jogar</legend>
        {!view.visible.length ? (
          <p className="py-6">
            {!onlySelected
              ? "Nenhum jogador com esse nome."
              : selected.size
                ? "Nenhum marcado com esse nome."
                : "Ninguém marcado ainda."}
          </p>
        ) : (
          <ul className="grid gap-x-10 md:grid-cols-2">
            {view.visible.map((player) => (
              <li key={player.id} className="border-b border-line">
                <label className="-mx-2 flex min-h-12 cursor-pointer items-center gap-4 px-2 py-2 hover:bg-tint/50 has-checked:bg-tint has-checked:font-semibold has-disabled:cursor-not-allowed has-disabled:text-muted">
                  <input
                    type="checkbox"
                    className="size-5 shrink-0 scroll-mt-4 scroll-mb-32 accent-pitch"
                    checked={selected.has(player.id)}
                    disabled={full && !selected.has(player.id)}
                    onChange={() => toggle(player.id)}
                  />
                  <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{player.name}</span>
                  <span className="shrink-0 font-semibold tabular-nums">
                    {formatRating(player.rating)}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </fieldset>
      <div className="sticky bottom-0 -mx-2 border-t border-edge bg-ground px-2 py-3">
        <Places taken={selected.size} />
        <div className="flex items-center justify-between gap-4">
          <p role="status" className="font-semibold tabular-nums">
            {selected.size} de {DRAW_SIZE} marcados
          </p>
          <button type="submit" className={buttonClass} disabled={!full || !open}>
            {phase === "submitting" ? "Montando os times..." : "Sortear 4 times"}
          </button>
        </div>
        {creation.isSuccess ? (
          <p role="status" className="mt-3">
            Sorteio registrado.{" "}
            <Link
              href={`/sorteios/${creation.data.id}`}
              className="font-semibold underline underline-offset-4"
            >
              Ver os times
            </Link>
          </p>
        ) : null}
        {creation.isError ? (
          <p role="alert" className="mt-3 max-w-[65ch] text-danger">
            {creation.error instanceof AccessError && creation.error.status === 400
              ? `Confira a seleção: são necessários ${DRAW_SIZE} jogadores diferentes.`
              : "Não foi possível confirmar o sorteio. Confira o histórico antes de tentar novamente; ele pode ter sido registrado."}
          </p>
        ) : null}
        {phase === "uncertain" ? (
          <Link href="/sorteios" className={linkClass}>
            Conferir histórico antes de sortear novamente
          </Link>
        ) : null}
      </div>
    </form>
  );
}
export function DrawCreation() {
  return (
    <PrivateWorkspace title="Quem vai jogar?" adminOnly>
      {(session) => <DrawCreationContent session={session} />}
    </PrivateWorkspace>
  );
}
