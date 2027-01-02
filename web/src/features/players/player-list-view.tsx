"use client";

import { useId, useState, type KeyboardEvent } from "react";
import { SearchIcon } from "@/components/icons";
import { inputClass } from "../access/private-workspace";

export type PlayerSort = "name" | "rating";

/** Lowercase without accents, so "joao" finds "João". */
function searchable(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("pt-BR")
    .trim();
}

/** Filters by name, then sorts A to Z or by the highest rating. */
export function arrangePlayers<T extends { id: string; name: string; rating: number }>(
  players: readonly T[],
  search: string,
  sort: PlayerSort,
  ratingOf: (player: T) => number = (player) => player.rating,
): T[] {
  const term = searchable(search);
  return players
    .filter((player) => searchable(player.name).includes(term))
    .sort(
      (left, right) =>
        (sort === "rating" ? ratingOf(right) - ratingOf(left) : 0) ||
        left.name.localeCompare(right.name, "pt-BR", { sensitivity: "base", numeric: true }),
    );
}

/**
 * Search and order shared by the roster and the draw selection.
 *
 * Sorting by rating uses the ratings from when the order was chosen. A rating
 * edited in the list would otherwise move its row away from under the pointer;
 * choosing the order again applies the new values.
 */
export function usePlayerListView<T extends { id: string; name: string; rating: number }>(
  players: readonly T[],
) {
  const [search, setSearch] = useState("");
  const [order, setOrder] = useState<{ sort: PlayerSort; ratings: Map<string, number> }>({
    sort: "name",
    ratings: new Map(),
  });
  return {
    search,
    setSearch,
    sort: order.sort,
    setSort: (sort: PlayerSort) =>
      setOrder({ sort, ratings: new Map(players.map((player) => [player.id, player.rating])) }),
    visible: arrangePlayers(
      players,
      search,
      order.sort,
      (player) => order.ratings.get(player.id) ?? player.rating,
    ),
  };
}

const sortOptions: { value: PlayerSort; label: string }[] = [
  { value: "name", label: "Nome" },
  { value: "rating", label: "Nota" },
];

export function PlayerListToolbar({
  search,
  onSearch,
  sort,
  onSort,
  onEnter,
  hint,
}: {
  search: string;
  onSearch: (value: string) => void;
  sort: PlayerSort;
  onSort: (sort: PlayerSort) => void;
  /** Runs instead of submitting the surrounding form. */
  onEnter?: () => void;
  /** One line below the search. It is announced when it changes. */
  hint?: string;
}) {
  const hintId = useId();
  function handleKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    onEnter?.();
  }
  return (
    <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
      <div className="min-w-0 flex-1 basis-64">
        <label className="block font-semibold">
          Buscar jogador
          <span className="relative block">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted" />
            <input
              className={`${inputClass} pl-12`}
              type="search"
              autoComplete="off"
              enterKeyHint={onEnter ? "done" : "search"}
              value={search}
              onChange={(event) => onSearch(event.target.value)}
              onKeyDown={handleKey}
              aria-describedby={hint ? hintId : undefined}
            />
          </span>
        </label>
        {hint ? (
          <p id={hintId} role="status" className="mt-2 text-sm text-muted">
            {hint}
          </p>
        ) : null}
      </div>
      <div
        role="group"
        aria-label="Ordenar por"
        className="flex basis-full items-center justify-between gap-4 sm:block sm:basis-auto"
      >
        <p aria-hidden="true" className="font-semibold">
          Ordenar por
        </p>
        <div className="flex rounded-xl border border-edge bg-white sm:mt-2">
          {sortOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={sort === option.value}
              onClick={() => onSort(option.value)}
              className="min-h-12 px-5 font-semibold transition-colors first:rounded-l-[11px] last:rounded-r-[11px] hover:bg-tint aria-pressed:bg-pitch aria-pressed:text-white motion-reduce:transition-none"
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
