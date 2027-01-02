"use client";

import Link from "next/link";
import { useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { formatRating } from "@/lib/format";
import { usePrivateError } from "../access/private-workspace";
import { ratePlayer, type PlayerSummary } from "./players-client";

function summary(player: PlayerSummary) {
  const parts = [];
  if (player.isOwnProfile) parts.push("Seu perfil.");
  if (player.myRating == null) parts.push("Falta a sua nota.");
  // With a single vote, yours, the group rating would only repeat the number beside it.
  if (player.myRating == null || player.evaluationCount !== 1)
    parts.push(`Nota da turma: ${formatRating(player.rating)}`);
  return parts.join(" ");
}

export function PlayerRow({ player, queryKey }: { player: PlayerSummary; queryKey: QueryKey }) {
  const client = useQueryClient();
  const rating = useMutation({
    mutationFn: (value: number) => ratePlayer(player.id, value),
    // Changes to the same player are sent in order, so the last choice wins.
    scope: { id: `rating-${player.id}` },
    onSuccess: (result, value) =>
      client.setQueryData<PlayerSummary[]>(queryKey, (previous) =>
        previous?.map((row) =>
          row.id === player.id
            ? {
                ...row,
                myRating: value,
                rating: result.rating,
                evaluationCount: result.evaluationCount,
              }
            : row,
        ),
      ),
  });
  usePrivateError(rating.error);
  const value = rating.isPending ? rating.variables : player.myRating;
  return (
    <li className="flex min-h-18 items-center justify-between gap-4 py-2">
      <div className="min-w-0 flex-1">
        <Link
          href={`/jogadores/${player.id}`}
          className="inline-flex min-h-8 items-center font-semibold underline underline-offset-4 [overflow-wrap:anywhere]"
        >
          {player.name}
        </Link>
        <p
          role={rating.isError ? "alert" : "status"}
          className={`text-sm ${rating.isError ? "text-danger" : "text-muted"}`}
        >
          {rating.isPending
            ? "Salvando a nota..."
            : rating.isError
              ? "A nota não foi salva. Escolha de novo."
              : `${rating.isSuccess ? "Nota salva. " : ""}${summary(player)}`}
        </p>
      </div>
      <select
        aria-label={`Sua nota para ${player.name}`}
        className="select-arrow min-h-12 w-20 shrink-0 rounded-xl border border-edge bg-white px-3 text-lg font-semibold tabular-nums"
        value={value ?? ""}
        onChange={(event) => rating.mutate(Number(event.target.value))}
      >
        <option value="" disabled>
          –
        </option>
        {Array.from({ length: 11 }, (_, option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </li>
  );
}
