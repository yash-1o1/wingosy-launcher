import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { invoke } from "@tauri-apps/api/core";
import ImmersiveModeApp from "./ImmersiveModeApp";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));
vi.mock("./useFullscreen", () => ({ useFullscreen: () => ({}) }));
vi.mock("./useGamepadKeyboardMapper", () => ({ useGamepadKeyboardMapper: vi.fn() }));
vi.mock("./AmbientAudioPlayer", () => ({ default: () => null }));
vi.mock("./ImmersiveGameDetails", () => ({ default: () => <h1>Details screen</h1> }));
vi.mock("../components/RomDownloadsView", () => ({ default: () => <h1>Downloads screen</h1> }));
vi.mock("../components/SyncMonitor", () => ({ default: () => <h1>Sync screen</h1> }));
vi.mock("../components/SaveSyncConflictDialog", () => ({ default: () => null }));
vi.mock("../components/Settings", () => ({
  default: () => (
    <>
      <h1>Settings screen</h1>
      <input aria-label="Server URL" />
      <div role="dialog" aria-label="Example dialog">
        <button type="button">Dialog action</button>
      </div>
    </>
  ),
}));

vi.mock("./ImmersiveLibrary", () => ({
  default: ({ loading, games, gridColumns, onSelectGame, onOpenSettings, onOpenDownloads, onOpenSync }) => loading ? null : (
    <div>
      <h1>Library</h1>
      <output aria-label="Grid columns">{gridColumns}</output>
      <button type="button" onClick={() => onSelectGame(games[0])}>Details</button>
      <button type="button" onClick={onOpenSettings}>Settings</button>
      <button type="button" onClick={onOpenDownloads}>Downloads</button>
      <button type="button" onClick={onOpenSync}>Sync</button>
    </div>
  ),
}));

let savedGridColumns;

beforeEach(() => {
  savedGridColumns = undefined;
  vi.mocked(invoke).mockReset().mockImplementation(async (command) => {
    if (command === "get_config") return { display: { big_picture: true, grid_columns: savedGridColumns } };
    if (command === "get_all_games") return [{ id: 1, platform_id: "snes" }];
    if (command === "get_platforms_with_games") return [];
    throw new Error(`Unexpected command ${command}`);
  });
});

describe("Immersive library density", () => {
  it("loads the saved columns and reloads them after leaving Settings", async () => {
    savedGridColumns = 4;
    renderImmersive();
    const columns = () => screen.findByRole("status", { name: "Grid columns" });
    expect(await columns()).toHaveTextContent("4");

    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    savedGridColumns = 6;
    fireEvent.keyDown(window, { key: "Home" });
    expect(await columns()).toHaveTextContent("6");
  });

  it("uses Comfortable when the saved density is invalid", async () => {
    savedGridColumns = 9;
    renderImmersive();
    expect(await screen.findByRole("status", { name: "Grid columns" })).toHaveTextContent("5");
  });
});
afterEach(cleanup);

function renderImmersive(onExit = vi.fn()) {
  render(<ImmersiveModeApp onExit={onExit} rommToken={null} rommUrl={null} onRommConnect={vi.fn()} />);
  return onExit;
}

describe("Immersive Home shortcut", () => {
  it.each(["Details", "Settings", "Downloads", "Sync"])("returns from %s to the library without exiting Immersive", async (view) => {
    const onExit = renderImmersive();
    fireEvent.click(await screen.findByRole("button", { name: view }));
    expect(screen.getByRole("heading", { name: `${view} screen` })).toBeInTheDocument();

    expect(fireEvent.keyDown(window, { key: "Home" })).toBe(false);
    expect(await screen.findByRole("heading", { name: "Library" })).toBeInTheDocument();
    expect(fireEvent.keyDown(window, { key: "Home" })).toBe(true);
    expect(onExit).not.toHaveBeenCalled();
  });

  it("leaves Home available to editable controls, dialogs, and modified shortcuts", async () => {
    renderImmersive();
    fireEvent.click(await screen.findByRole("button", { name: "Settings" }));

    expect(fireEvent.keyDown(screen.getByRole("textbox"), { key: "Home" })).toBe(true);
    expect(fireEvent.keyDown(screen.getByRole("button", { name: "Dialog action" }), { key: "Home" })).toBe(true);
    expect(fireEvent.keyDown(window, { key: "Home", ctrlKey: true })).toBe(true);
    expect(screen.getByRole("heading", { name: "Settings screen" })).toBeInTheDocument();
  });
});
