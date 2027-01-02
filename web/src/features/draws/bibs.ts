/**
 * Bib of each team, by its number in the draw (1 to 4). The number is always
 * written beside or on the color, so color is never the only sign.
 */
const bibs: Record<number, string> = {
  1: "bg-team-1 text-ink",
  2: "bg-team-2 text-white",
  3: "bg-team-3 text-white",
  4: "bg-team-4 text-white",
};

export function bibClass(team: number) {
  return bibs[team] ?? "bg-team-4 text-white";
}
