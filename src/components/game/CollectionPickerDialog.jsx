import { useRef } from "react";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemText from "@mui/material/ListItemText";
import Typography from "@mui/material/Typography";
import { activateControllerFocus, moveControllerFocus } from "../../utils/controllerFocus";

export default function CollectionPickerDialog({ open, onClose, collections, onPick, gameName }) {
  const manual = (collections || []).filter((c) => !c.is_smart);
  const listRef = useRef(null);

  function handleKeyDown(event) {
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      if (moveControllerFocus(listRef.current, event.key === "ArrowDown" ? 1 : -1)) {
        event.preventDefault();
      }
    } else if (event.key === "Enter" && listRef.current?.contains(document.activeElement)) {
      event.preventDefault();
      if (!event.repeat) activateControllerFocus(listRef.current);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      onKeyDown={handleKeyDown}
      data-gamepad-dialog=""
      maxWidth="sm"
      fullWidth
    >
      <DialogTitle>Add to collection</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Choose a collection for <strong>{gameName}</strong>. Smart collections are managed automatically.
        </Typography>
        {manual.length === 0 ? (
          <Typography color="text.secondary">Create a manual collection in the library first.</Typography>
        ) : (
          <List ref={listRef} dense>
            {manual.map((c, index) => (
              <ListItem key={c.id} disablePadding>
                <ListItemButton
                  component="button"
                  type="button"
                  autoFocus={index === 0}
                  onClick={() => {
                    onPick(c.id);
                    onClose();
                  }}
                >
                  <ListItemText primary={c.name} />
                </ListItemButton>
              </ListItem>
            ))}
          </List>
        )}
      </DialogContent>
    </Dialog>
  );
}
