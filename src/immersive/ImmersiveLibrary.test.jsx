import { useState } from "react";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ImmersiveLibrary from "./ImmersiveLibrary";

vi.mock("../ThemeContext", () => ({
  useAppTheme: () => ({ colors: { primary: "#0088ff", primaryLight: "#33aaff" } }),
}));

vi.mock("./ImmersiveGameTile", () => ({
  default: ({ game, onFocus }) => <button type="button" onFocus={onFocus}>{game.name}</button>,
}));

const initialGames = ["123 Racer", "Ástral", "Avian", "Буря"].map((name, id) => ({ id, name }));

function LibraryFixture({
  onSelectGame = vi.fn(),
  games = initialGames,
  gridColumns = undefined,
  platformDisplayNameById = undefined,
}) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [selectedPlatformId, setSelectedPlatformId] = useState("");
  const [sortBy, setSortBy] = useState("name");
  return (
    <ImmersiveLibrary
      loading={false}
      error={null}
      games={games}
      platformDisplayNameById={platformDisplayNameById}
      selectedPlatformId={selectedPlatformId}
      onSelectedPlatformChange={setSelectedPlatformId}
      sortBy={sortBy}
      onSortChange={setSortBy}
      gridColumns={gridColumns}
      selectedIndex={selectedIndex}
      onSelectedIndexChange={setSelectedIndex}
      onSelectGame={onSelectGame}
      onExitImmersive={vi.fn()}
      onOpenSettings={vi.fn()}
      onOpenDownloads={vi.fn()}
      onOpenSync={vi.fn()}
      onToggleFavorite={vi.fn()}
    />
  );
}

describe("Immersive library initial jumps", () => {
  afterEach(cleanup);

  it("jumps to the first matching title, folds accents, and wraps from the last initial", () => {
    render(<LibraryFixture />);
    const library = screen.getByTestId("immersive-library");
    const picker = screen.getByRole("combobox", { name: "Jump to initial" });
    expect(within(picker).getAllByRole("option").map((option) => option.textContent)).toEqual(["#", "A", "Б"]);

    fireEvent.change(picker, { target: { value: "A" } });
    expect(screen.getByRole("button", { name: "Ástral" })).toHaveFocus();
    fireEvent.keyDown(library, { key: "]" });
    expect(screen.getByRole("button", { name: "Буря" })).toHaveFocus();
    fireEvent.keyDown(library, { key: "]" });
    expect(screen.getByRole("button", { name: "123 Racer" })).toHaveFocus();
  });

  it("leaves picker keys to the native control and keeps section navigation available", () => {
    const onSelectGame = vi.fn();
    render(<LibraryFixture onSelectGame={onSelectGame} />);
    const picker = screen.getByRole("combobox", { name: "Jump to initial" });
    fireEvent.keyDown(picker, { key: "Enter" });
    expect(onSelectGame).not.toHaveBeenCalled();

    fireEvent.keyDown(screen.getByTestId("immersive-library"), { key: "PageDown" });
    expect(screen.queryByRole("combobox", { name: "Jump to initial" })).not.toBeInTheDocument();
  });

  it("orders displayed titles and jumps to initials using the same article-free title", () => {
    const games = ["A Short Hike", "An Odyssey", "The Legend of Zelda", "Metroid"].map((name, id) => ({ id, name }));
    render(<LibraryFixture games={games} />);
    const library = screen.getByTestId("immersive-library");
    const picker = screen.getByRole("combobox", { name: "Jump to initial" });
    expect(within(picker).getAllByRole("option").map(({ textContent }) => textContent)).toEqual(["L", "M", "O", "S"]);
    expect(screen.getByRole("button", { name: "The Legend of Zelda" }).closest("[data-immersive-index]"))
      .toHaveAttribute("data-immersive-index", "0");

    fireEvent.change(picker, { target: { value: "O" } });
    expect(screen.getByRole("button", { name: "An Odyssey" })).toHaveFocus();
    fireEvent.keyDown(library, { key: "]" });
    expect(screen.getByRole("button", { name: "A Short Hike" })).toHaveFocus();
    expect(picker).toHaveValue("S");
  });

  it("returns from another section to the first game in All on Home", () => {
    render(<LibraryFixture />);
    const library = screen.getByTestId("immersive-library");
    const initial = () => screen.getByRole("combobox", { name: "Jump to initial" });
    fireEvent.change(initial(), { target: { value: "A" } });
    expect(fireEvent.keyDown(library, { key: "Home" })).toBe(true);
    expect(initial()).toHaveValue("A");

    fireEvent.keyDown(library, { key: "PageDown" });
    expect(screen.getByText("No games found.")).toBeInTheDocument();
    expect(fireEvent.keyDown(library, { key: "Home" })).toBe(false);
    expect(initial()).toHaveValue("#");
  });
});

describe("Immersive library sorting", () => {
  afterEach(cleanup);

  it("sorts the selected platform and leaves the picker focused", () => {
    const games = [
      { id: 1, name: "Alpha", platform_id: "snes", personal_rating: 1 },
      { id: 2, name: "Beta", platform_id: "nes", personal_rating: 5 },
      { id: 3, name: "Gamma", platform_id: "snes", personal_rating: 4 },
    ];
    const onSelectGame = vi.fn();
    render(<LibraryFixture games={games} onSelectGame={onSelectGame} />);
    const library = screen.getByTestId("immersive-library");
    fireEvent.change(screen.getByRole("combobox", { name: "Platform" }), { target: { value: "snes" } });
    const sort = screen.getByRole("combobox", { name: "Sort by" });
    sort.focus();
    fireEvent.change(sort, { target: { value: "personal_rating" } });
    expect(sort).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Beta" })).not.toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Jump to initial" })).not.toBeInTheDocument();
    fireEvent.keyDown(library, { key: "Enter" });
    expect(onSelectGame).toHaveBeenLastCalledWith(games[2]);
  });

  it("cycles sort from X in All and restores the choice after visiting Favorites", () => {
    render(<LibraryFixture />);
    const library = screen.getByTestId("immersive-library");
    const sort = () => screen.getByRole("combobox", { name: "Sort by" });
    fireEvent.keyDown(library, { key: "x" });
    expect(sort()).toHaveValue("last_played");
    fireEvent.keyDown(library, { key: "x", repeat: true });
    expect(sort()).toHaveValue("last_played");
    fireEvent.keyDown(library, { key: "PageDown" });
    expect(screen.queryByRole("combobox", { name: "Sort by" })).not.toBeInTheDocument();
    fireEvent.keyDown(library, { key: "x" });
    fireEvent.keyDown(library, { key: "PageUp" });
    expect(sort()).toHaveValue("last_played");
  });
});

describe("Immersive library platform filtering", () => {
  afterEach(cleanup);

  const games = [
    { id: 1, name: "F-Zero", platform_id: "snes", is_favorite: true },
    { id: 2, name: "Metroid", platform_id: "nes", is_favorite: true },
    { id: 3, name: "Zelda", platform_id: "snes" },
  ];
  const names = new Map([["snes", "Super Nintendo"], ["nes", "Nintendo Entertainment System"]]);

  it("filters the visible games, count, and title initials", () => {
    render(<LibraryFixture games={games} platformDisplayNameById={names} />);
    const platform = screen.getByRole("combobox", { name: "Platform" });
    expect(within(platform).getAllByRole("option").map(({ textContent }) => textContent)).toEqual([
      "All platforms", "Nintendo Entertainment System", "Super Nintendo",
    ]);
    expect(screen.getByRole("status")).toHaveTextContent("3 games");

    platform.focus();
    fireEvent.change(platform, { target: { value: "snes" } });
    expect(platform).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent("2 games");
    expect(screen.queryByRole("button", { name: "Metroid" })).not.toBeInTheDocument();
    const initials = screen.getByRole("combobox", { name: "Jump to initial" });
    expect(within(initials).getAllByRole("option").map(({ textContent }) => textContent)).toEqual(["F", "Z"]);
  });

  it("cycles platforms in All and returns to the full library on Home", () => {
    render(<LibraryFixture games={games} platformDisplayNameById={names} />);
    const library = screen.getByTestId("immersive-library");
    const platform = () => screen.getByRole("combobox", { name: "Platform" });

    fireEvent.keyDown(library, { key: "," });
    expect(platform()).toHaveValue("snes");
    fireEvent.keyDown(library, { key: "." });
    expect(platform()).toHaveValue("");
    fireEvent.keyDown(library, { key: "." });
    expect(platform()).toHaveValue("nes");
    expect(screen.getByRole("status")).toHaveTextContent(/^1 game$/);

    fireEvent.keyDown(library, { key: "PageDown" });
    expect(screen.queryByRole("combobox", { name: "Platform" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "F-Zero" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Metroid" })).toBeInTheDocument();
    expect(fireEvent.keyDown(library, { key: "." })).toBe(true);

    fireEvent.keyDown(library, { key: "PageUp" });
    expect(platform()).toHaveValue("nes");
    fireEvent.keyDown(library, { key: "Home" });
    expect(platform()).toHaveValue("");
  });

  it("clears the filter when the selected platform disappears", () => {
    const { rerender } = render(<LibraryFixture games={games} platformDisplayNameById={names} />);
    const platform = screen.getByRole("combobox", { name: "Platform" });
    fireEvent.change(platform, { target: { value: "nes" } });

    rerender(<LibraryFixture games={games.filter((game) => game.platform_id === "snes")} platformDisplayNameById={names} />);
    expect(platform).toHaveValue("");
    expect(screen.getByRole("status")).toHaveTextContent("2 games");
    rerender(<LibraryFixture games={games} platformDisplayNameById={names} />);
    expect(platform).toHaveValue("");
    expect(screen.getByRole("status")).toHaveTextContent("3 games");
  });
});

describe("Immersive Installed view", () => {
  afterEach(cleanup);

  it("cycles to Installed and applies the existing platform and sort controls", () => {
    const games = [
      { id: 1, name: "Alpha", platform_id: "snes", personal_rating: 1, local_file_path: "Alpha.sfc" },
      { id: 2, name: "Beta", platform_id: "snes", personal_rating: 5, local_file_path: "Beta.sfc" },
      { id: 3, name: "Cloud", platform_id: "snes", sync_state: "RemoteOnly", local_file_path: "stale.sfc" },
      { id: 4, name: "Missing", platform_id: "snes", local_file_path: " " },
      { id: 5, name: "Zelda", platform_id: "nes", local_file_path: "Zelda.nes" },
    ];
    const onSelectGame = vi.fn();
    render(<LibraryFixture games={games} onSelectGame={onSelectGame} />);
    const library = screen.getByTestId("immersive-library");
    fireEvent.keyDown(library, { key: "PageUp" });

    expect(screen.getByRole("button", { name: "Installed", pressed: true })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("3 games");
    expect(screen.queryByRole("button", { name: "Cloud" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Missing" })).not.toBeInTheDocument();

    fireEvent.change(screen.getByRole("combobox", { name: "Platform" }), { target: { value: "snes" } });
    expect(screen.getByRole("status")).toHaveTextContent("2 games");
    const initials = screen.getByRole("combobox", { name: "Jump to initial" });
    expect(within(initials).getAllByRole("option").map(({ textContent }) => textContent)).toEqual(["A", "B"]);
    fireEvent.change(screen.getByRole("combobox", { name: "Sort by" }), { target: { value: "personal_rating" } });
    fireEvent.keyDown(library, { key: "Enter" });
    expect(onSelectGame).toHaveBeenLastCalledWith(games[1]);
  });

  it("shows an empty Installed view and returns to the full library with Home", () => {
    render(<LibraryFixture />);
    fireEvent.click(screen.getByRole("button", { name: "Installed" }));
    expect(screen.getByText("No games found.")).toBeInTheDocument();

    fireEvent.keyDown(screen.getByTestId("immersive-library"), { key: "Home" });
    expect(screen.getByRole("button", { name: "All", pressed: true })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "123 Racer" })).toBeInTheDocument();
  });
});

describe("Immersive library density", () => {
  afterEach(cleanup);

  it("keeps the preferred column through a short row until moving horizontally", () => {
    const games = Array.from({ length: 6 }, (_, id) => ({ id, name: `Game ${id + 1}` }));
    render(<LibraryFixture games={games} gridColumns={4} />);
    const library = screen.getByTestId("immersive-library");
    const press = (key) => fireEvent.keyDown(library, { key });
    const game = (number) => screen.getByRole("button", { name: `Game ${number}` });

    press("ArrowRight");
    press("ArrowRight");
    press("ArrowRight");
    expect(game(4)).toHaveFocus();
    press("ArrowUp");
    expect(game(4)).toHaveFocus();

    press("ArrowDown");
    expect(game(6)).toHaveFocus();
    press("ArrowDown");
    expect(game(6)).toHaveFocus();
    press("ArrowUp");
    expect(game(4)).toHaveFocus();

    press("ArrowDown");
    press("ArrowLeft");
    expect(game(5)).toHaveFocus();
    press("ArrowUp");
    expect(game(1)).toHaveFocus();
  });

  it.each([4, 5, 6])("shows %i columns and uses them for vertical navigation", (gridColumns) => {
    const games = Array.from({ length: 14 }, (_, id) => ({ id, name: `Game ${String(id).padStart(2, "0")}` }));
    render(<LibraryFixture games={games} gridColumns={gridColumns} />);
    const library = screen.getByTestId("immersive-library");
    const firstGame = screen.getByRole("button", { name: games[0].name });
    const grid = firstGame.closest("[data-immersive-index]").parentElement;
    expect(grid).toHaveStyle({ gridTemplateColumns: `repeat(${gridColumns}, minmax(0, 1fr))` });

    fireEvent.keyDown(library, { key: "ArrowDown" });
    expect(screen.getByRole("button", { name: games[gridColumns].name })).toHaveFocus();
    fireEvent.keyDown(document.activeElement, { key: "ArrowUp" });
    expect(firstGame).toHaveFocus();
  });
});
