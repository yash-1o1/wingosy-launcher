import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { invoke } from "@tauri-apps/api/core";
import { afterEach, expect, it, vi } from "vitest";
import RomDownloadValidation from "./RomDownloadValidation";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

it("checks once at a time and reports missing and unavailable downloads", async () => {
  vi.mocked(invoke).mockResolvedValue({ present: 3, missing: ["F-Zero"], unavailable: ["Metroid"] });
  render(<RomDownloadValidation />);
  fireEvent.click(screen.getByRole("button", { name: "Validate Downloads" }));
  const working = screen.getByRole("button", { name: "Checking downloads…" });
  expect(working).toBeDisabled();
  fireEvent.click(working);
  expect(invoke).toHaveBeenCalledExactlyOnceWith("validate_downloads");

  const report = await screen.findByRole("alert");
  expect(report).toHaveTextContent("3 present · 1 missing · 1 unavailable");
  expect(screen.getByText("Missing downloads").parentElement).toHaveTextContent("F-Zero");
  expect(screen.getByText("Unavailable downloads").parentElement).toHaveTextContent("Metroid");
  expect(screen.getByRole("button", { name: "Validate Downloads" })).toBeEnabled();
});

it("reports errors and allows a retry", async () => {
  vi.mocked(invoke)
    .mockRejectedValueOnce(new Error("Unable to open the library"))
    .mockResolvedValueOnce({ present: 0, missing: [], unavailable: [] });
  render(<RomDownloadValidation />);
  fireEvent.click(screen.getByRole("button", { name: "Validate Downloads" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Unable to open the library");

  fireEvent.click(screen.getByRole("button", { name: "Validate Downloads" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("No tracked RomM downloads to check.");
});
