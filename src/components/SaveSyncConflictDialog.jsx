import { useEffect, useRef } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import Stack from "@mui/material/Stack";

export default function SaveSyncConflictDialog({
  conflict,
  overwriting = false,
  error = "",
  onSkipUpload,
  onOverwrite,
}) {
  const skipButtonRef = useRef(null);
  const overwriteButtonRef = useRef(null);
  const open = Boolean(conflict);

  useEffect(() => {
    if (open && !overwriting) skipButtonRef.current?.focus();
  }, [open, overwriting]);

  function handleKeyDown(event) {
    event.stopPropagation();
    if (overwriting) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      skipButtonRef.current?.focus();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      overwriteButtonRef.current?.focus();
    }
  }

  return (
    <Dialog
      open={open}
      onClose={overwriting ? undefined : onSkipUpload}
      onKeyDown={handleKeyDown}
      aria-describedby="save-sync-conflict-description"
      maxWidth="sm"
      fullWidth
    >
      <DialogTitle>Save upload blocked</DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          <DialogContentText id="save-sync-conflict-description">
            RomM has a newer or conflicting save for <strong>{conflict?.game_name}</strong>.
          </DialogContentText>
          <DialogContentText>
            Skip the upload to keep both copies. Replacing the RomM save uploads the local copy and leaves it on this PC.
          </DialogContentText>
          {conflict?.reason ? <Alert severity="warning">{conflict.reason}</Alert> : null}
          {error ? <Alert severity="error">{error}</Alert> : null}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button
          ref={skipButtonRef}
          variant="contained"
          disabled={overwriting}
          onClick={onSkipUpload}
          autoFocus
        >
          Skip upload
        </Button>
        <Button
          ref={overwriteButtonRef}
          color="error"
          disabled={overwriting}
          onClick={onOverwrite}
        >
          {overwriting ? "Replacing…" : "Replace RomM save"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
