import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

export default function GameDownloadButtonLabel({ action, isDownloading, percent, size }) {
  const progress = Number.isFinite(percent) ? ` ${Math.round(percent)}%` : "…";
  const label = isDownloading ? `Downloading${progress}` : action;

  return (
    <Box component="span" sx={{ display: "flex", flexDirection: "column", lineHeight: 1.15 }}>
      <span>{label}</span>
      {!isDownloading && size && (
        <Typography component="span" variant="caption" color="inherit" sx={{ opacity: 0.75 }}>
          {size}
        </Typography>
      )}
    </Box>
  );
}
