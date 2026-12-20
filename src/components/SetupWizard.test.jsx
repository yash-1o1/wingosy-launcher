import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import SetupWizard from "./SetupWizard";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn() }));
vi.mock("@tauri-apps/plugin-dialog", () => ({ open: vi.fn() }));
vi.mock("@tauri-apps/plugin-shell", () => ({ open: vi.fn() }));
vi.mock("../immersive/useGamepadKeyboardMapper", () => ({ useGamepadKeyboardMapper: vi.fn() }));

beforeEach(() => vi.resetAllMocks());
afterEach(cleanup);

function button(name) {
  return screen.getByRole("button", { name });
}

function deferred() {
  /** @type {(value: unknown) => void} */
  let resolve;
  const promise = new Promise((settle) => { resolve = settle; });
  return { promise, resolve };
}

it("keeps setup on the current step when a confirmation key repeats", async () => {
  render(<SetupWizard onComplete={vi.fn()} onRommConnect={vi.fn()} />);
  fireEvent.keyDown(window, { key: "Enter" });
  const skip = await screen.findByRole("button", { name: "Skip" });
  skip.focus();

  expect(fireEvent.keyDown(window, { key: "Enter", repeat: true })).toBe(false);
  expect(fireEvent.keyDown(skip, { key: "Enter", repeat: true })).toBe(false);
  expect(skip).toHaveFocus();
  expect(screen.getByRole("heading", { name: "Connect to RomM Server" })).toBeInTheDocument();

  fireEvent.keyDown(window, { key: "Enter" });
  expect(await screen.findByRole("heading", { name: "Select ROM Folder" })).toBeInTheDocument();
});

it("waits for a scan and runs only one setup completion at a time", async () => {
  const scan = deferred();
  const complete = deferred();
  vi.mocked(open).mockResolvedValue("C:\\ROMs");
  vi.mocked(invoke).mockImplementation((command) => {
    if (command === "scan_directory") return scan.promise;
    if (command === "complete_setup") return complete.promise;
    throw new Error(`Unexpected command ${command}`);
  });
  const onComplete = vi.fn();
  render(<SetupWizard onComplete={onComplete} onRommConnect={vi.fn()} />);
  fireEvent.click(button("Get Started"));
  fireEvent.click(button("Skip"));
  fireEvent.click(button("Browse"));
  fireEvent.click(await screen.findByRole("button", { name: "Continue" }));

  fireEvent.click(button("Scan Local ROMs"));
  expect(button("Skip")).toBeDisabled();
  fireEvent.click(button("Skip"));
  expect(invoke).toHaveBeenCalledTimes(1);

  await act(() => { scan.resolve([{ platform_id: "snes" }]); });
  expect(screen.getByText("Found 1 games from local scan!")).toBeInTheDocument();
  fireEvent.click(button("Finish"));
  expect(button("Finishing…")).toBeDisabled();
  expect(button("Back")).toBeDisabled();
  fireEvent.click(button("Finishing…"));
  expect(invoke).toHaveBeenCalledTimes(2);
  expect(invoke).toHaveBeenLastCalledWith("complete_setup", { romsDirectory: "C:\\ROMs" });
  expect(onComplete).not.toHaveBeenCalled();

  await act(() => { complete.resolve(undefined); });
  expect(onComplete).toHaveBeenCalledOnce();
});

it("lets the user retry if saving setup fails", async () => {
  vi.mocked(invoke).mockRejectedValueOnce(new Error("Could not save setup")).mockResolvedValueOnce(undefined);
  const onComplete = vi.fn();
  render(<SetupWizard onComplete={onComplete} onRommConnect={vi.fn()} />);
  fireEvent.click(button("Get Started"));
  fireEvent.click(button("Skip"));
  fireEvent.click(button("Skip"));
  fireEvent.click(button("Skip"));

  expect(await screen.findByText("Could not save setup")).toBeInTheDocument();
  expect(invoke).toHaveBeenLastCalledWith("complete_setup", { romsDirectory: null });
  expect(onComplete).not.toHaveBeenCalled();
  expect(button("Skip")).toBeEnabled();
  await act(() => { fireEvent.click(button("Skip")); });
  expect(onComplete).toHaveBeenCalledOnce();
});
