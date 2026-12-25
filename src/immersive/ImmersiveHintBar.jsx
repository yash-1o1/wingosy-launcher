import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Stack from "@mui/material/Stack";
import { alpha } from "@mui/material/styles";

function Hint({ label, detail, hideBelow }) {
  return (
    <Stack
      direction="row"
      spacing={1}
      useFlexGap
      alignItems="center"
      sx={{
        maxWidth: "100%",
        overflowWrap: "anywhere",
        ...(hideBelow && { [`@container immersive-hints (max-width: ${hideBelow}px)`]: { display: "none" } }),
      }}
    >
      <Box
        sx={(t) => ({
          px: 1,
          py: 0.35,
          borderRadius: 1.25,
          bgcolor: alpha(t.palette.common.white, 0.08),
          border: `1px solid ${alpha(t.palette.common.white, 0.12)}`,
        })}
      >
        <Typography variant="caption" sx={{ fontWeight: 800, letterSpacing: "0.03em" }}>
          {label}
        </Typography>
      </Box>
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 650 }}>
        {detail}
      </Typography>
    </Stack>
  );
}

export default function ImmersiveHintBar({ view, visible = true }) {
  if (!visible) return null;

  const hints =
    view === "details"
      ? [
          { label: "D-pad / Stick", detail: "Navigate", hideBelow: 440 },
          { label: "A / Enter", detail: "Play" },
          { label: "B / Esc / Home", detail: "Back to library" },
          { label: "View / H", detail: "Hide help" },
        ]
      : view === "settings"
        ? [
            { label: "D-pad / Stick", detail: "Navigate", hideBelow: 440 },
            { label: "A / Enter", detail: "Select" },
            { label: "B / Esc / Home", detail: "Back to library" },
            { label: "View / H", detail: "Hide help" },
          ]
        : view === "downloads" || view === "sync"
          ? [
              { label: "B / Esc / Home", detail: "Back to library" },
              { label: "View / H", detail: "Hide help" },
            ]
        : [
            { label: "D-pad / Stick", detail: "Move", hideBelow: 640 },
            { label: "A / Enter", detail: "Open" },
            { label: "Y / F", detail: "Favorite", hideBelow: 440 },
            { label: "B / Esc", detail: "Exit" },
            { label: "LB/RB", detail: "Switch library view" },
            { label: "Menu / S", detail: "Settings", hideBelow: 440 },
            { label: "View / H", detail: "Hide help" },
          ];

  return (
    <Box
      data-testid="immersive-hintbar"
      sx={(t) => ({
        flexShrink: 0,
        containerType: "inline-size",
        containerName: "immersive-hints",
        mx: 2.25,
        mb: 2,
        borderRadius: 3,
        px: 2.25,
        py: 1.4,
        border: `1px solid ${alpha(t.palette.common.white, 0.12)}`,
        bgcolor: alpha(t.palette.background.paper, 0.58),
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
        boxShadow: `0 18px 60px ${alpha("#000", 0.52)}`,
      })}
    >
      <Stack direction="row" useFlexGap alignItems="center" sx={{ flexWrap: "wrap", columnGap: 2.5, rowGap: 1 }}>
        {hints.map(({ label, detail, hideBelow }) => (
          <Hint key={label} label={label} detail={detail} hideBelow={hideBelow} />
        ))}
      </Stack>
    </Box>
  );
}

