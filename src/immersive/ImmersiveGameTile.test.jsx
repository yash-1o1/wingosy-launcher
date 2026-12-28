import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ImmersiveGameTile from "./ImmersiveGameTile";
import { MuiTestProvider } from "../test/muiHarness";
import { DEFAULT_COVER_APPEARANCE } from "../utils/coverAppearance";

vi.mock("../ThemeContext", () => ({
  useAppTheme: () => ({
    colors: { primary: "#0088ff" },
    coverAppearance: DEFAULT_COVER_APPEARANCE,
  }),
}));

const game = { id: 1, name: "F-Zero", platform_id: "snes", cover_path: "https://example.com/f-zero.png" };

function tile(downloadProgress, gameData = {}) {
  return (
    <MuiTestProvider>
      <ImmersiveGameTile game={{ ...game, ...gameData }} focused={false} downloadProgress={downloadProgress} onFocus={vi.fn()} onSelect={vi.fn()} />
    </MuiTestProvider>
  );
}

afterEach(cleanup);

describe("Immersive cover download progress", () => {
  it("reveals cover color from the bottom and updates the percentage", () => {
    const { container, rerender } = render(tile({ percent: 0 }));
    const progress = screen.getByRole("progressbar", { name: "Download progress" });
    const fill = container.querySelector('img[alt=""]');
    expect(fill).toHaveStyle({ clipPath: "inset(100% 0 0)" });
    expect(screen.getAllByRole("img")).toHaveLength(1);
    expect(progress).toHaveTextContent("0%");

    rerender(tile({ percent: 64 }));
    expect(fill).toHaveStyle({ clipPath: "inset(36% 0 0)" });
    expect(progress).toHaveAttribute("aria-valuenow", "64");
    expect(progress).toHaveTextContent("64%");

    rerender(tile({ percent: 100 }));
    expect(fill).toHaveStyle({ clipPath: "inset(0% 0 0)" });
    rerender(tile(null));
    expect(fill).not.toBeInTheDocument();
    expect(progress).not.toBeInTheDocument();
  });

  it("uses an indeterminate bar until the total is known", () => {
    const { container } = render(tile({ percent: null }));
    expect(screen.getByRole("progressbar", { name: "Download progress" })).not.toHaveAttribute("aria-valuenow");
    expect(container.querySelector('img[alt=""]')).not.toBeInTheDocument();
  });

  it("keeps download progress visible if the cover fails to load", () => {
    const { container, rerender } = render(tile({ percent: 25 }));
    fireEvent.error(screen.getByRole("img", { name: game.name }));
    expect(screen.queryByRole("img", { name: game.name })).not.toBeInTheDocument();
    expect(screen.getByText(game.name)).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Download progress" })).toHaveAttribute("aria-valuenow", "25");

    const replacement = "https://example.com/f-zero-repaired.png";
    rerender(tile({ percent: 25 }, { cover_path: replacement }));
    expect(screen.getByRole("img", { name: game.name })).toHaveAttribute("src", replacement);
    expect(container.querySelector('img[alt=""]')).toHaveAttribute("src", replacement);
    expect(screen.getByRole("progressbar", { name: "Download progress" })).toHaveAttribute("aria-valuenow", "25");
  });
});

describe("Immersive cover status badges", () => {
  it.each(["local_only", "synced"])("shows favorite and installed badges for a %s game with a local file", (syncState) => {
    render(tile(null, { sync_state: syncState, local_file_path: "C:\\ROMs\\F-Zero.sfc", is_favorite: true }));
    expect(screen.getByRole("img", { name: "Favorite" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Installed" })).toBeInTheDocument();
  });

  it("replaces status badges with progress while a cloud game is downloading", () => {
    const cloudGame = { sync_state: "remote_only", local_file_path: null, is_favorite: true, cover_path: null };
    const { rerender } = render(tile(null, cloudGame));
    expect(screen.getByRole("img", { name: "Cloud only" })).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Installed" })).not.toBeInTheDocument();

    rerender(tile({ percent: null }, cloudGame));
    expect(screen.getByRole("progressbar", { name: "Download progress" })).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Cloud only" })).not.toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Favorite" })).not.toBeInTheDocument();

    rerender(tile(null, { ...cloudGame, sync_state: "synced", local_file_path: "C:\\ROMs\\F-Zero.sfc" }));
    expect(screen.getByRole("img", { name: "Installed" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Favorite" })).toBeInTheDocument();
  });
});
