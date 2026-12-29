import { useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import { invoke } from "@tauri-apps/api/core";

export default function RomDownloadValidation() {
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");

  async function validate() {
    if (busy) return;
    setBusy(true);
    setReport(null);
    setError("");
    try {
      setReport(await invoke("validate_downloads"));
    } catch (error) {
      setError(error?.message || String(error));
    } finally {
      setBusy(false);
    }
  }

  const total = report ? report.present + report.missing.length + report.unavailable.length : 0;
  const issues = report ? [
    { label: "Missing", games: report.missing },
    { label: "Unavailable", games: report.unavailable },
  ].filter(({ games }) => games.length > 0) : [];

  return (
    <Box sx={{ mt: 3 }}>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        Check the file paths of tracked RomM downloads.
      </Typography>
      <Button variant="outlined" onClick={validate} disabled={busy}>
        {busy ? "Checking downloads…" : "Validate Downloads"}
      </Button>
      {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
      {report && (
        <Alert severity={issues.length ? "warning" : total ? "success" : "info"} sx={{ mt: 2 }}>
          {total
            ? `${report.present} present · ${report.missing.length} missing · ${report.unavailable.length} unavailable`
            : "No tracked RomM downloads to check."}
          {issues.map(({ label, games }) => (
            <Box component="details" key={label} sx={{ mt: 1 }}>
              <Box component="summary" sx={{ cursor: "pointer" }}>{label} downloads</Box>
              <Box component="ul" sx={{ my: 1, pl: 3, maxHeight: 176, overflowY: "auto", overflowWrap: "anywhere" }}>
                {games.map((name, index) => <li key={`${index}-${name}`}>{name}</li>)}
              </Box>
            </Box>
          ))}
        </Alert>
      )}
    </Box>
  );
}
