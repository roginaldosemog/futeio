"use client";

import { useState } from "react";
import { useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { AccessError } from "@/lib/api-client";
import { writeFailure } from "@/lib/write-outcome";
import { secondaryClass, usePrivateError } from "../access/private-workspace";
import { CreatePlayerForm } from "./create-player-form";
import { CreatedPlayerReceipt } from "./created-player-receipt";
import { createPlayer, type CreatePlayerInput, type PlayerSummary } from "./players-client";

function creationError(error: unknown) {
  if (error instanceof AccessError) {
    if (error.status === 400) return "Confira o nome e a nota, um número inteiro de 0 a 10.";
    if (error.status === 403) return "Atualize a página e tente cadastrar novamente.";
    if (error.status === 409) return "Seu perfil já está cadastrado. Confira a lista de jogadores.";
    if (error.status === 429)
      return "Muitas tentativas. Aguarde alguns minutos e atualize a lista antes de tentar novamente.";
  }
  return "Não foi possível confirmar o cadastro. Atualize a lista antes de tentar novamente.";
}

/**
 * Creating a player is not idempotent, and its result carries a personal link
 * that is shown once (catalog: docs/web-estados.md):
 *
 * - `editing` / `rejected`: the form may be corrected and submitted.
 * - `submitting`: one request in flight.
 * - `created`: recorded. The receipt shows the link and the cleared form takes
 *   the next player, whose submission discards the receipt.
 * - `uncertain`: it may have been recorded. Closed until the roster refreshes.
 * - `reviewed`: the roster was refreshed after an uncertain result, so the
 *   administrator can see whether the player is there and submit again.
 */
type PlayerCreationPhase =
  "editing" | "submitting" | "created" | "rejected" | "uncertain" | "reviewed";

export function PlayerRegistration({
  queryKey,
  ownProfileExists,
  refreshing,
  onRefresh,
}: {
  queryKey: QueryKey;
  ownProfileExists: boolean;
  refreshing: boolean;
  /** Resolves to true when the roster was read again. */
  onRefresh: () => Promise<boolean>;
}) {
  const client = useQueryClient();
  // The uncertain failure that a successful roster refresh already reconciled.
  const [reconciled, setReconciled] = useState<unknown>(null);
  const creation = useMutation({
    mutationFn: createPlayer,
    onSuccess: (result, input) => {
      const created = { ...result.player, myRating: input.initialRating, evaluationCount: 1 };
      client.setQueryData<PlayerSummary[]>(queryKey, (previous = []) => [
        ...previous.filter((player) => player.id !== created.id),
        created,
      ]);
      // A failed list refresh must not turn a confirmed POST into a failed creation.
      void client.invalidateQueries({ queryKey });
    },
  });
  usePrivateError(creation.error);
  const phase: PlayerCreationPhase = creation.isPending
    ? "submitting"
    : creation.isSuccess
      ? "created"
      : !creation.isError
        ? "editing"
        : writeFailure(creation.error) === "rejected"
          ? "rejected"
          : creation.error === reconciled
            ? "reviewed"
            : "uncertain";

  async function save(input: CreatePlayerInput) {
    try {
      await creation.mutateAsync(input);
      return true;
    } catch {
      return false;
    }
  }
  async function review() {
    if (await onRefresh()) setReconciled(creation.error);
  }

  return (
    <section aria-label="Cadastro de jogador" data-state={phase}>
      <CreatePlayerForm
        onSubmit={save}
        pending={phase === "submitting"}
        ownProfileExists={ownProfileExists}
        blocked={phase === "uncertain"}
        errorMessage={
          phase === "rejected" || phase === "uncertain" ? creationError(creation.error) : undefined
        }
        notice={
          phase === "reviewed"
            ? "Lista atualizada. Confira se o jogador já aparece nela antes de cadastrar novamente."
            : undefined
        }
        recovery={
          phase === "uncertain" ? (
            <button
              type="button"
              className={`${secondaryClass} mt-4`}
              disabled={refreshing}
              onClick={review}
            >
              {refreshing ? "Atualizando..." : "Atualizar lista"}
            </button>
          ) : null
        }
      />
      {creation.isSuccess ? (
        <CreatedPlayerReceipt key={creation.data.player.id} result={creation.data} />
      ) : null}
    </section>
  );
}
