import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import SaveSyncConflictDialog from "./SaveSyncConflictDialog";
import { MuiTestProvider } from "../test/muiHarness";

const conflict = {
  game_id: 42,
  game_name: "Conflict Quest",
  reason: "RomM has a newer save after this play session; local upload was blocked",
};

function renderDialog(props = {}) {
  return render(
    <MuiTestProvider>
      <SaveSyncConflictDialog
        conflict={conflict}
        onSkipUpload={vi.fn()}
        onOverwrite={vi.fn()}
        {...props}
      />
    </MuiTestProvider>
  );
}

afterEach(cleanup);

describe("SaveSyncConflictDialog", () => {
  it("defaults focus to the non-destructive choice and supports horizontal navigation", async () => {
    renderDialog();
    const skip = screen.getByRole("button", { name: "Skip upload" });
    const overwrite = screen.getByRole("button", { name: "Replace RomM save" });

    await waitFor(() => expect(skip).toHaveFocus());
    expect(skip.nextElementSibling).toBe(overwrite);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "ArrowRight" });
    expect(overwrite).toHaveFocus();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "ArrowLeft" });
    expect(skip).toHaveFocus();
  });

  it("only calls the overwrite action from the replacement button", () => {
    const onSkipUpload = vi.fn();
    const onOverwrite = vi.fn();
    renderDialog({ onSkipUpload, onOverwrite });

    fireEvent.click(screen.getByRole("button", { name: "Skip upload" }));
    expect(onSkipUpload).toHaveBeenCalledOnce();
    expect(onOverwrite).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Replace RomM save" }));
    expect(onOverwrite).toHaveBeenCalledOnce();
    expect(onSkipUpload).toHaveBeenCalledOnce();
  });

  it("keeps overwrite explicit and disables dismissal while it is running", () => {
    const onSkipUpload = vi.fn();
    const onOverwrite = vi.fn();
    renderDialog({ onSkipUpload, onOverwrite, overwriting: true });

    expect(screen.getByRole("button", { name: "Replacing…" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Skip upload" })).toBeDisabled();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(onSkipUpload).not.toHaveBeenCalled();
    expect(onOverwrite).not.toHaveBeenCalled();
  });
});
