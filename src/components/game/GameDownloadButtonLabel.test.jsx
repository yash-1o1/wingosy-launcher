import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import GameDownloadButtonLabel from "./GameDownloadButtonLabel";

describe("GameDownloadButtonLabel", () => {
  it("shows indeterminate progress until the transfer reports a percentage", () => {
    const props = { action: "Download", isDownloading: true, size: "2.00 GB" };
    const { rerender } = render(<GameDownloadButtonLabel {...props} percent={null} />);

    expect(screen.getByText("Downloading…")).toBeInTheDocument();
    expect(screen.queryByText("2.00 GB")).not.toBeInTheDocument();

    rerender(<GameDownloadButtonLabel {...props} percent={0} />);
    expect(screen.getByText("Downloading 0%")).toBeInTheDocument();

    rerender(<GameDownloadButtonLabel {...props} percent={42} />);
    expect(screen.getByText("Downloading 42%")).toBeInTheDocument();
  });

  it("shows the ready action and file size after the transfer completes", () => {
    const props = { action: "Re-download", percent: 100, size: "2.00 GB" };
    const { rerender } = render(<GameDownloadButtonLabel {...props} isDownloading />);
    expect(screen.getByText("Downloading 100%")).toBeInTheDocument();

    rerender(<GameDownloadButtonLabel {...props} isDownloading={false} />);
    expect(screen.getByText("Re-download")).toBeInTheDocument();
    expect(screen.getByText("2.00 GB")).toBeInTheDocument();
  });
});
