import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRouter } from "next/navigation";
import { currentSession } from "../access/access-client";
import { getDraw, type Draw } from "./draws-client";
import { DrawResult } from "./draw-result";

jest.mock("next/navigation", () => ({ useRouter: jest.fn(), usePathname: () => "/sorteios/draw" }));
jest.mock("../access/access-client", () => ({
  ...jest.requireActual("../access/access-client"),
  currentSession: jest.fn(),
}));
jest.mock("./draws-client", () => ({ getDraw: jest.fn() }));

const draw = {
  id: "draw",
  createdAt: "2026-12-31T17:30:00.000Z",
  seed: "seed",
  algorithmVersion: "algorithm",
  calculationVersion: "calculation",
  spread: 0,
  variance: 0,
  teams: [1, 2, 3, 4].map((number) => ({
    number,
    total: 35,
    average: 7,
    players: Array.from({ length: 5 }, (_, index) => ({
      id: `player-${number}-${index}`,
      name: `João & Cia ${number}-${index}`,
      rating: 7,
    })),
  })),
} as unknown as Draw;

beforeEach(() => {
  jest
    .mocked(useRouter)
    .mockReturnValue({ replace: jest.fn(), push: jest.fn() } as unknown as ReturnType<
      typeof useRouter
    >);
  jest
    .mocked(currentSession)
    .mockResolvedValue({ role: "PLAYER", identityId: "player", groupId: "group" });
  jest.mocked(getDraw).mockResolvedValue(draw);
});

it("names each team in text and lists its five players and totals", async () => {
  render(<DrawResult id="draw" />);
  for (const number of [1, 2, 3, 4]) {
    const team = await screen.findByRole("region", { name: `Time ${number}` });
    expect(within(team).getByRole("heading", { name: `Time ${number}` })).toBeVisible();
    expect(within(team).getAllByRole("listitem")).toHaveLength(5);
    expect(team).toHaveTextContent("Soma 35,00 Média 7,00");
  }
});

it("sends to WhatsApp the same text that it copies", async () => {
  const user = userEvent.setup();
  render(<DrawResult id="draw" />);
  const link = await screen.findByRole("link", { name: "Enviar no WhatsApp" });
  await user.click(screen.getByRole("button", { name: "Copiar times" }));
  const copied = await navigator.clipboard.readText();
  const url = new URL((link as HTMLAnchorElement).href);
  expect(url.origin + url.pathname).toBe("https://wa.me/");
  // "&" in a name must not cut the message.
  expect(url.searchParams.get("text")).toBe(copied);
  expect(copied).toContain("Time 4\nJoão & Cia 4-0");
  expect(link).toHaveAttribute("rel", "noreferrer");
});
