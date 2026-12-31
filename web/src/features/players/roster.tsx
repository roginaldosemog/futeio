"use client";

import { useQuery } from "@tanstack/react-query";
import { type SessionResponse } from "../access/access-client";
import { PrivateWorkspace, secondaryClass, usePrivateError } from "../access/private-workspace";
import { PlayerListToolbar, usePlayerListView } from "./player-list-view";
import { PlayerRegistration } from "./player-registration";
import { PlayerRow } from "./player-row";
import { listPlayers } from "./players-client";

function RosterContent({ session }: { session: SessionResponse }) {
  const queryKey = ["roster", session.groupId, session.identityId];
  const query = useQuery({ queryKey, queryFn: ({ signal }) => listPlayers(signal) });
  const players = query.data ?? [];
  const view = usePlayerListView(players);
  const expired = usePrivateError(query.error);
  if (expired) return <p role="status">Verificando seu acesso...</p>;
  if (query.isPending) return <p role="status">Carregando jogadores...</p>;
  const admin = session.role === "ADMIN";
  const failure = query.isError ? (
    <div className="mt-8">
      <p role="alert" className="text-[#8b3028]">
        Não foi possível carregar os jogadores.
      </p>
      <button
        type="button"
        className={`${secondaryClass} mt-4`}
        disabled={query.isFetching}
        onClick={() => void query.refetch()}
      >
        Tentar novamente
      </button>
    </div>
  ) : null;
  if (!query.data) return failure;
  return (
    <div>
      {admin ? (
        <PlayerRegistration
          queryKey={queryKey}
          ownProfileExists={players.some((player) => player.isOwnProfile)}
          refreshing={query.isFetching}
          onRefresh={async () => (await query.refetch()).isSuccess}
        />
      ) : null}
      {failure}
      {!players.length ? (
        <p className="mt-10 text-[#3c5b4b]">
          {admin
            ? "Nenhum jogador ainda. Cadastre o primeiro acima."
            : "O administrador ainda não cadastrou jogadores."}
        </p>
      ) : (
        <section aria-label="Lista de jogadores" className={admin ? "mt-10" : undefined}>
          <PlayerListToolbar
            search={view.search}
            onSearch={view.setSearch}
            sort={view.sort}
            onSort={view.setSort}
          />
          <div className="mt-6 flex justify-between gap-4 border-b border-[#6b8576] pb-3 text-sm font-semibold">
            <p role="status">
              {view.search.trim()
                ? `${view.visible.length} de ${players.length} jogadores`
                : `${players.length} ${players.length === 1 ? "jogador" : "jogadores"}`}
            </p>
            <p className="w-20 shrink-0">Sua nota</p>
          </div>
          {view.visible.length ? (
            <ul aria-label="Jogadores da pelada" className="divide-y divide-[#d6e2db]">
              {view.visible.map((player) => (
                <PlayerRow key={player.id} player={player} queryKey={queryKey} />
              ))}
            </ul>
          ) : (
            <p className="mt-6">Nenhum jogador com esse nome.</p>
          )}
        </section>
      )}
    </div>
  );
}

export function Roster() {
  return (
    <PrivateWorkspace title="Jogadores">
      {(session) => <RosterContent session={session} />}
    </PrivateWorkspace>
  );
}
