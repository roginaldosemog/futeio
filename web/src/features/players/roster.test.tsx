import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRouter } from "next/navigation";
import { currentSession, AccessError, logout } from "../access/access-client";
import { arrangePlayers } from "./player-list-view";
import { listPlayers, ratePlayer } from "./players-client";
import { Roster } from "./roster";

jest.mock("next/navigation", () => ({ useRouter: jest.fn(), usePathname: () => "/jogadores" }));
jest.mock("../access/access-client", () => ({
  ...jest.requireActual("../access/access-client"),
  currentSession: jest.fn(),
  logout: jest.fn(),
}));
jest.mock("./players-client", () => ({ listPlayers: jest.fn(), ratePlayer: jest.fn() }));
const replace = jest.fn();
const session = { role: "PLAYER" as const, identityId: "identity", groupId: "group" };
type Evaluations = Awaited<ReturnType<typeof ratePlayer>>;
function evaluations(rating: number, evaluationCount: number) {
  return { rating, evaluationCount } as Evaluations;
}
beforeEach(() => {
  replace.mockClear();
  jest.mocked(ratePlayer).mockReset();
  jest.mocked(logout).mockReset();
  jest.mocked(useRouter).mockReturnValue({ replace } as unknown as ReturnType<typeof useRouter>);
  jest.mocked(currentSession).mockReset().mockResolvedValue(session);
  jest
    .mocked(listPlayers)
    .mockReset()
    .mockResolvedValue([
      { id: "2", name: "Beto", rating: 6, isOwnProfile: false, myRating: null, evaluationCount: 1 },
      { id: "1", name: "Ána", rating: 7.25, isOwnProfile: true, myRating: 8, evaluationCount: 4 },
      { id: "3", name: "Caio", rating: 9, isOwnProfile: false, myRating: 9, evaluationCount: 1 },
    ]);
});
async function names() {
  const list = await screen.findByRole("list", { name: "Jogadores da pelada" });
  return within(list)
    .getAllByRole("link")
    .map((link) => link.textContent);
}
it("shows each player's rating beside the group's, with links to the profiles", async () => {
  render(<Roster />);
  expect(await screen.findByRole("link", { name: "Ána" })).toHaveAttribute("href", "/jogadores/1");
  expect(screen.getByText("Seu perfil. Nota da turma: 7,25")).toBeInTheDocument();
  expect(screen.getByText("Falta a sua nota. Nota da turma: 6,00")).toBeInTheDocument();
  expect(screen.getByRole("combobox", { name: "Sua nota para Ána" })).toHaveValue("8");
  expect(screen.getByRole("combobox", { name: "Sua nota para Beto" })).toHaveValue("");
  expect(screen.getByRole("link", { name: "Jogadores" })).toHaveAttribute("aria-current", "page");
});
it("sorts by name or by the highest rating", async () => {
  const user = userEvent.setup();
  render(<Roster />);
  expect(await names()).toEqual(["Ána", "Beto", "Caio"]);
  await user.click(screen.getByRole("button", { name: "Nota" }));
  expect(await names()).toEqual(["Caio", "Ána", "Beto"]);
  expect(screen.getByRole("button", { name: "Nota" })).toHaveAttribute("aria-pressed", "true");
  await user.click(screen.getByRole("button", { name: "Nome" }));
  expect(await names()).toEqual(["Ána", "Beto", "Caio"]);
});
it("breaks rating ties by name and reads numbers in names as numbers", () => {
  const player = (name: string, rating: number) => ({ id: name, name, rating });
  const players = [player("Camisa 10", 5), player("Camisa 2", 5), player("Zeca", 8)];
  expect(arrangePlayers(players, "", "rating").map(({ name }) => name)).toEqual([
    "Zeca",
    "Camisa 2",
    "Camisa 10",
  ]);
});
it("filters ignoring accents and explains an empty search result", async () => {
  const user = userEvent.setup();
  render(<Roster />);
  const search = await screen.findByRole("searchbox", { name: "Buscar jogador" });
  await user.type(search, "ana");
  expect(await names()).toEqual(["Ána"]);
  expect(screen.getByText("1 de 3 jogadores")).toBeInTheDocument();
  await user.clear(search);
  await user.type(search, "ninguém");
  expect(screen.getByText("Nenhum jogador com esse nome.")).toBeInTheDocument();
});
it("saves a rating from the list without moving the row until the order is chosen again", async () => {
  const user = userEvent.setup();
  jest.mocked(ratePlayer).mockResolvedValue(evaluations(10, 2));
  render(<Roster />);
  await user.click(await screen.findByRole("button", { name: "Nota" }));
  const rating = screen.getByRole("combobox", { name: "Sua nota para Beto" });
  await user.selectOptions(rating, "10");
  expect(await screen.findByText("Nota salva. Nota da turma: 10,00")).toBeInTheDocument();
  expect(jest.mocked(ratePlayer).mock.calls).toEqual([["2", 10]]);
  expect(rating).toHaveValue("10");
  expect(await names()).toEqual(["Caio", "Ána", "Beto"]);
  await user.click(screen.getByRole("button", { name: "Nota" }));
  expect(await names()).toEqual(["Beto", "Caio", "Ána"]);
});
it("sends quick changes to the same player in order", async () => {
  const user = userEvent.setup();
  let finish!: (value: Evaluations) => void;
  jest
    .mocked(ratePlayer)
    .mockReturnValueOnce(new Promise((resolve) => (finish = resolve)))
    .mockResolvedValueOnce(evaluations(7, 2));
  render(<Roster />);
  const rating = await screen.findByRole("combobox", { name: "Sua nota para Beto" });
  await user.selectOptions(rating, "4");
  await user.selectOptions(rating, "7");
  expect(ratePlayer).toHaveBeenCalledTimes(1);
  await act(async () => finish(evaluations(4, 2)));
  await waitFor(() => expect(ratePlayer).toHaveBeenCalledTimes(2));
  expect(await screen.findByText("Nota salva. Nota da turma: 7,00")).toBeInTheDocument();
  expect(rating).toHaveValue("7");
});
it("restores the previous rating and says so when saving fails", async () => {
  const user = userEvent.setup();
  jest.mocked(ratePlayer).mockRejectedValue(new AccessError(503));
  render(<Roster />);
  const rating = await screen.findByRole("combobox", { name: "Sua nota para Ána" });
  await user.selectOptions(rating, "3");
  expect(await screen.findByRole("alert")).toHaveTextContent("A nota não foi salva");
  expect(rating).toHaveValue("8");
});
it("does not request private players without an authenticated session", async () => {
  jest.mocked(currentSession).mockRejectedValue(new AccessError(401));
  render(<Roster />);
  await waitFor(() => expect(replace).toHaveBeenCalledWith("/entrar"));
  expect(listPlayers).not.toHaveBeenCalled();
});
it("offers a retry when the session or the list cannot be read", async () => {
  const user = userEvent.setup();
  jest.mocked(currentSession).mockRejectedValueOnce(new AccessError(503));
  jest.mocked(listPlayers).mockRejectedValueOnce(new AccessError(503));
  render(<Roster />);
  expect(await screen.findByRole("alert")).toHaveTextContent("verificar seu acesso");
  await user.click(screen.getByRole("button", { name: "Tentar novamente" }));
  expect(await screen.findByText("Não foi possível carregar os jogadores.")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Tentar novamente" }));
  expect(await names()).toHaveLength(3);
});
it("keeps the page when leaving fails and goes to login once it succeeds", async () => {
  const user = userEvent.setup();
  jest.mocked(logout).mockRejectedValueOnce(new AccessError(503)).mockResolvedValue(undefined);
  render(<Roster />);
  await user.click(await screen.findByRole("button", { name: "Sair" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível sair");
  expect(replace).not.toHaveBeenCalled();
  await user.click(screen.getByRole("button", { name: "Sair" }));
  await waitFor(() => expect(replace).toHaveBeenCalledWith("/entrar"));
});
