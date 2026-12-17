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

function tile(downloadProgress) {
  return (
    <MuiTestProvider>
      <ImmersiveGameTile game={game} focused={false} downloadProgress={downloadProgress} onFocus={vi.fn()} onSelect={vi.fn()} />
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
    render(tile({ percent: 25 }));
    fireEvent.error(screen.getByRole("img", { name: game.name }));
    expect(screen.queryByRole("img", { name: game.name })).not.toBeInTheDocument();
    expect(screen.getByText(game.name)).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Download progress" })).toHaveAttribute("aria-valuenow", "25");
  });
});
