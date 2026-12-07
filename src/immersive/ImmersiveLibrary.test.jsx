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

function LibraryFixture({ onSelectGame = vi.fn() }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const games = ["123 Racer", "Ástral", "Avian", "Буря"].map((name, id) => ({ id, name }));
  return (
    <ImmersiveLibrary
      loading={false}
      error={null}
      games={games}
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
