import { render, screen, within } from "@testing-library/react";
import { useRouter } from "next/navigation";
import { currentSession } from "../access/access-client";
import { listDraws, type Draw } from "./draws-client";
import { DrawHistory } from "./draw-history";

jest.mock("next/navigation", () => ({ useRouter: jest.fn(), usePathname: () => "/sorteios" }));
jest.mock("../access/access-client", () => ({
  ...jest.requireActual("../access/access-client"),
  currentSession: jest.fn(),
}));
jest.mock("./draws-client", () => ({ listDraws: jest.fn() }));

it("opens a draw by its title and names each total in text, not only by color", async () => {
  jest
    .mocked(useRouter)
    .mockReturnValue({ replace: jest.fn(), push: jest.fn() } as unknown as ReturnType<
      typeof useRouter
    >);
  jest
    .mocked(currentSession)
    .mockResolvedValue({ role: "PLAYER", identityId: "player", groupId: "group" });
  jest.mocked(listDraws).mockResolvedValue([
    {
      id: "draw",
      createdAt: "2026-12-31T17:30:00.000Z",
      spread: 1,
      teams: [1, 2, 3, 4].map((number) => ({ number, total: 30 + number, players: [] })),
    } as unknown as Draw,
  ]);
  render(<DrawHistory />);
  const link = await screen.findByRole("link", { name: /^Times de / });
  expect(link).toHaveAttribute("href", "/sorteios/draw");
  const totals = within(screen.getByRole("list", { name: "Soma de cada time" }));
  expect(totals.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
    "Time 1 31,00",
    "Time 2 32,00",
    "Time 3 33,00",
    "Time 4 34,00",
  ]);
});
