import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ImmersiveLibrary from "./ImmersiveLibrary";

vi.mock("../ThemeContext", () => ({
  useAppTheme: () => ({ colors: { primary: "#0088ff", primaryLight: "#33aaff" } }),
}));

vi.mock("./ImmersiveGameTile", () => ({
  default: ({ game, onFocus }) => <button type="button" onFocus={onFocus}>{game.name}</button>,
}));

const initialGames = ["123 Racer", "Ástral", "Avian", "Буря"].map((name, id) => ({ id, name }));

function LibraryFixture({ onSelectGame = vi.fn(), games = initialGames, gridColumns = undefined }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  return (
    <ImmersiveLibrary
      loading={false}
      error={null}
      games={games}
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
    expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual(["#", "A", "Б"]);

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
    expect(screen.getAllByRole("option").map(({ textContent }) => textContent)).toEqual(["L", "M", "O", "S"]);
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

describe("Immersive library density", () => {
  afterEach(cleanup);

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
