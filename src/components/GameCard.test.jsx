import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import GameCard from "./GameCard";
import { MuiTestProvider } from "../test/muiHarness";

const game = {
  id: 1,
  name: "Super Mario World",
  platform_id: "snes",
  cover_path: null,
  sync_state: "synced",
  local_file_path: "C:\\ROMs\\Super Mario World.sfc",
};

function renderCard(showPlatformBadge) {
  return render(
    <MuiTestProvider>
      <GameCard
        game={game}
        onClick={vi.fn()}
        onToggleFavorite={vi.fn()}
        onLaunch={vi.fn()}
        showPlatformBadge={showPlatformBadge}
      />
    </MuiTestProvider>
  );
}

afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

describe("GameCard platform badge", () => {
  it("shows the platform in mixed-platform views", () => {
    renderCard(true);
    expect(screen.getByText("SNES")).toBeInTheDocument();
  });

  it("hides the platform in a single-platform view", () => {
    renderCard(false);
    expect(screen.queryByText("SNES")).not.toBeInTheDocument();
  });
});

describe("GameCard new badge", () => {
  it("shows NEW for an installed, newly added, unplayed game", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-21T16:00:00Z"));
    render(
      <MuiTestProvider>
        <GameCard
          game={{ ...game, created_at: "2026-10-21T04:00:00Z", play_count: 0, last_played_at: null }}
          onClick={vi.fn()}
          onToggleFavorite={vi.fn()}
          onLaunch={vi.fn()}
        />
      </MuiTestProvider>
    );
    expect(screen.getByLabelText("New game")).toBeInTheDocument();
  });
});

describe("GameCard cover recovery", () => {
  it("tries a new cover source after a failure and retries an old source when it returns", () => {
    const original = "https://example.com/original.png";
    const replacement = "https://example.com/new.png";
    const card = (coverPath, isFavorite = false) => (
      <MuiTestProvider>
        <GameCard
          game={{ ...game, cover_path: coverPath, is_favorite: isFavorite }}
          onClick={vi.fn()}
          onToggleFavorite={vi.fn()}
          onLaunch={vi.fn()}
        />
      </MuiTestProvider>
    );
    const { rerender } = render(card(original));
    const cover = () => screen.getByRole("img", { name: game.name });
    fireEvent.error(cover());
    rerender(card(original, true));
    expect(screen.queryByRole("img", { name: game.name })).not.toBeInTheDocument();

    rerender(card(replacement));
    expect(cover()).toHaveAttribute("src", replacement);
    rerender(card(original));
    expect(cover()).toHaveAttribute("src", original);
  });
});
