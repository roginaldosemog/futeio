import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRouter } from "next/navigation";
import { AccessError, currentSession } from "../access/access-client";
import { createPlayer, listPlayers } from "./players-client";
import { Roster } from "./roster";

jest.mock("next/navigation", () => ({ useRouter: jest.fn(), usePathname: () => "/jogadores" }));
jest.mock("../access/access-client", () => ({
  ...jest.requireActual("../access/access-client"),
  currentSession: jest.fn(),
}));
jest.mock("./players-client", () => ({
  createPlayer: jest.fn(),
  listPlayers: jest.fn(),
  ratePlayer: jest.fn(),
}));
const replace = jest.fn();
const listMock = jest.mocked(listPlayers);
const createMock = jest.mocked(createPlayer);
const player = { id: "player-id", name: "Colega", rating: 7, isOwnProfile: false };
const accessUrl = "https://futeio.example.test/acesso/jogador#token=fixture-secret";
const uncertain =
  "Não foi possível confirmar o cadastro. Atualize a lista antes de tentar novamente.";

beforeEach(() => {
  jest.mocked(useRouter).mockReturnValue({ replace } as unknown as ReturnType<typeof useRouter>);
  replace.mockClear();
  listMock.mockReset();
  createMock.mockReset();
  jest
    .mocked(currentSession)
    .mockResolvedValue({ role: "ADMIN", identityId: "admin-id", groupId: "group-id" });
  listMock.mockResolvedValue([]);
});

async function fillAndSubmit(user: ReturnType<typeof userEvent.setup>) {
  await user.type(await screen.findByRole("textbox", { name: "Nome" }), "Colega");
  await user.type(screen.getByRole("spinbutton", { name: "Nota, 0 a 10" }), "7");
  await user.click(screen.getByRole("button", { name: "Cadastrar jogador" }));
}

it("invites the administrator to register the first player", async () => {
  render(<Roster />);
  expect(
    await screen.findByText("Nenhum jogador ainda. Cadastre o primeiro acima."),
  ).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Cadastrar jogador" })).toBeEnabled();
});
it("does not offer registration to a player", async () => {
  jest
    .mocked(currentSession)
    .mockResolvedValue({ role: "PLAYER", identityId: "player", groupId: "group-id" });
  render(<Roster />);
  expect(
    await screen.findByText("O administrador ainda não cadastrou jogadores."),
  ).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Cadastrar jogador" })).not.toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Sortear" })).not.toBeInTheDocument();
});
it("lists the new player and leaves the form ready, keeping the link out of the list", async () => {
  const user = userEvent.setup();
  const copy = jest.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
  createMock.mockResolvedValue({ player, accessUrl });
  listMock.mockResolvedValueOnce([]).mockResolvedValue([player]);
  const { unmount } = render(<Roster />);
  await fillAndSubmit(user);
  const list = await screen.findByRole("list", { name: "Jogadores da pelada" });
  expect(within(list).getByRole("link", { name: "Colega" })).toBeInTheDocument();
  const name = screen.getByRole("textbox", { name: "Nome" });
  await waitFor(() => expect(name).toHaveFocus());
  expect(name).toHaveValue("");
  await user.click(screen.getByRole("button", { name: "Copiar link de acesso" }));
  expect(copy).toHaveBeenCalledWith(accessUrl);
  expect(await screen.findByText("Link copiado.")).toBeInTheDocument();
  expect(document.body).not.toHaveTextContent(accessUrl);
  expect(createMock).toHaveBeenCalledTimes(1);
  unmount();
  render(<Roster />);
  await screen.findByRole("textbox", { name: "Nome" });
  expect(screen.queryByRole("button", { name: "Copiar link de acesso" })).not.toBeInTheDocument();
});
it("shows the link for manual copy when the clipboard is unavailable", async () => {
  const user = userEvent.setup();
  jest.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("blocked"));
  createMock.mockResolvedValue({ player, accessUrl });
  render(<Roster />);
  await fillAndSubmit(user);
  await user.click(await screen.findByRole("button", { name: "Copiar link de acesso" }));
  expect(await screen.findByText(accessUrl)).toBeInTheDocument();
});
it("discards the previous link when the next player is registered", async () => {
  const user = userEvent.setup();
  createMock
    .mockResolvedValueOnce({ player, accessUrl })
    .mockRejectedValueOnce(new AccessError(400));
  render(<Roster />);
  await fillAndSubmit(user);
  await screen.findByRole("button", { name: "Copiar link de acesso" });
  await waitFor(() => expect(screen.getByRole("textbox", { name: "Nome" })).toHaveFocus());
  await fillAndSubmit(user);
  expect(await screen.findByRole("alert")).toHaveTextContent("Confira o nome e a nota");
  expect(screen.queryByRole("button", { name: "Copiar link de acesso" })).not.toBeInTheDocument();
  expect(screen.getByRole("textbox", { name: "Nome" })).toHaveValue("Colega");
  expect(screen.getByRole("button", { name: "Cadastrar jogador" })).toBeEnabled();
});
it("preserves a confirmed registration if the following list refresh fails", async () => {
  const user = userEvent.setup();
  listMock.mockResolvedValueOnce([]).mockRejectedValue(new AccessError(503));
  createMock.mockResolvedValue({ player, accessUrl });
  render(<Roster />);
  await fillAndSubmit(user);
  expect(await screen.findByText("Não foi possível carregar os jogadores.")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Colega" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Copiar link de acesso" })).toBeInTheDocument();
  expect(screen.queryByText(uncertain)).not.toBeInTheDocument();
  expect(createMock).toHaveBeenCalledTimes(1);
});
it("asks to check the list after an uncertain result, then blocks again on a new one", async () => {
  const user = userEvent.setup();
  createMock
    .mockRejectedValueOnce(new AccessError(503))
    .mockRejectedValueOnce(new AccessError(503));
  render(<Roster />);
  await fillAndSubmit(user);
  expect(await screen.findByRole("alert")).toHaveTextContent(uncertain);
  expect(screen.getByRole("button", { name: "Cadastrar jogador" })).toBeDisabled();
  expect(createMock).toHaveBeenCalledTimes(1);
  await user.click(screen.getByRole("button", { name: "Atualizar lista" }));
  expect(
    await screen.findByText(
      "Lista atualizada. Confira se o jogador já aparece nela antes de cadastrar novamente.",
    ),
  ).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(screen.getByRole("textbox", { name: "Nome" })).toHaveValue("Colega");
  await user.click(screen.getByRole("button", { name: "Cadastrar jogador" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(uncertain);
  expect(screen.getByRole("button", { name: "Cadastrar jogador" })).toBeDisabled();
  expect(createMock).toHaveBeenCalledTimes(2);
});
it("hides the players and leaves when a refresh reports a revoked session", async () => {
  const user = userEvent.setup();
  listMock.mockResolvedValueOnce([player]).mockRejectedValue(new AccessError(401));
  createMock.mockRejectedValue(new AccessError(503));
  render(<Roster />);
  await fillAndSubmit(user);
  await user.click(await screen.findByRole("button", { name: "Atualizar lista" }));
  await waitFor(() => expect(replace).toHaveBeenCalledWith("/entrar"));
  expect(screen.queryByText("Colega")).not.toBeInTheDocument();
});
it("explains a profile conflict and never creates automatically again", async () => {
  const user = userEvent.setup();
  createMock.mockRejectedValue(new AccessError(409));
  render(<Roster />);
  await fillAndSubmit(user);
  expect(
    await screen.findByText("Seu perfil já está cadastrado. Confira a lista de jogadores."),
  ).toBeInTheDocument();
  expect(createMock).toHaveBeenCalledTimes(1);
});
