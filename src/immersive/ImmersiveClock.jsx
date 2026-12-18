import { useEffect, useState } from "react";
import Typography from "@mui/material/Typography";

const MINUTE_MS = 60_000;

export default function ImmersiveClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    let timerId;

    function update() {
      window.clearTimeout(timerId);
      const current = new Date();
      setNow(current);
      timerId = window.setTimeout(update, MINUTE_MS - (current.getTime() % MINUTE_MS));
    }

    update();
    window.addEventListener("focus", update);
    return () => {
      window.clearTimeout(timerId);
      window.removeEventListener("focus", update);
    };
  }, []);

  return (
    <Typography
      component="time"
      dateTime={now.toISOString()}
      variant="body2"
      color="text.secondary"
      sx={{ alignSelf: "flex-end", px: 3, py: 0.5, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}
    >
      {now.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
    </Typography>
  );
}
