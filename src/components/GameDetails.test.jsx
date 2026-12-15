import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import GameDetails from "./GameDetails";

vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn().mockResolvedValue({}),
  convertFileSrc: (path) => `http://asset.localhost/${encodeURIComponent(path)}`,
}));

const title = "Example Game";
const cover = "https://romm.example/cover.jpg";
const localScreenshot = "C:\\Wingosy\\Screenshots\\game.png";
const remoteScreenshot = "https://romm.example/game.png";

function renderDetails(artwork) {
  render(
    <GameDetails
      game={{ id: 1, name: title, platform_id: "snes", play_time_minutes: 0, ...artwork }}
      platforms={[]}
      onBack={vi.fn()}
      onLaunch={vi.fn()}
      onToggleFavorite={vi.fn()}
      onGameUpdate={vi.fn()}
      rommUrl={null}
      rommToken={null}
    />,
  );
}

describe("desktop game details artwork", () => {
  afterEach(cleanup);

  it("uses a screenshot if there is no cover", () => {
    renderDetails({ screenshot_paths: ["", remoteScreenshot] });
    expect(screen.getByRole("img", { name: title })).toHaveAttribute("src", remoteScreenshot);
  });

  it("tries local and remote screenshots after a cover fails and keeps the title if all images fail", () => {
    renderDetails({ cover_path: cover, screenshot_paths: [localScreenshot, remoteScreenshot] });
    const hero = () => screen.getByRole("img", { name: title });

    expect(hero()).toHaveAttribute("src", cover);
    fireEvent.error(hero());
    expect(hero()).toHaveAttribute("src", `http://asset.localhost/${encodeURIComponent(localScreenshot)}`);
    fireEvent.error(hero());
    expect(hero()).toHaveAttribute("src", remoteScreenshot);
    fireEvent.error(hero());

    expect(screen.queryByRole("img", { name: title })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
  });
});
