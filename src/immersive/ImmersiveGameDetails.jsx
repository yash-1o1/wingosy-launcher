import { useState, useRef } from "react";
import { useRomDownloads, formatDownloadLabel } from "../RomDownloadsContext";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Chip from "@mui/material/Chip";
import Paper from "@mui/material/Paper";
import Divider from "@mui/material/Divider";
import Alert from "@mui/material/Alert";
import LinearProgress from "@mui/material/LinearProgress";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogActions from "@mui/material/DialogActions";
import Tooltip from "@mui/material/Tooltip";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import CloudDownloadIcon from "@mui/icons-material/CloudDownload";
import DeleteIcon from "@mui/icons-material/Delete";
import FavoriteIcon from "@mui/icons-material/Favorite";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import FolderOpenIcon from "@mui/icons-material/FolderOpen";
import RefreshIcon from "@mui/icons-material/Refresh";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import SaveIcon from "@mui/icons-material/Save";
import SportsEsportsIcon from "@mui/icons-material/SportsEsports";
import MemoryIcon from "@mui/icons-material/Memory";
import SystemUpdateIcon from "@mui/icons-material/SystemUpdate";
import AlbumIcon from "@mui/icons-material/Album";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
import TagIcon from "@mui/icons-material/Tag";
import FolderSpecialIcon from "@mui/icons-material/FolderSpecial";
import StarOutlineIcon from "@mui/icons-material/StarOutline";
import { alpha } from "@mui/material/styles";
import { invoke, convertFileSrc } from "@tauri-apps/api/core";
import { useAppTheme } from "../ThemeContext";
import GameScreenshotsSection from "../components/game/GameScreenshotsSection";
import GameTitleText from "../components/game/GameTitleText";
import GameDownloadButtonLabel from "../components/game/GameDownloadButtonLabel";
import { gameDetailHeadingSx, gameDetailPlatformChipSx } from "../components/game/gameDetailTextStyles";
import GameAchievementsSection from "../components/game/GameAchievementsSection";
import CollectionPickerDialog from "../components/game/CollectionPickerDialog";
import PersonalGameFieldsDialog from "../components/game/PersonalGameFieldsDialog";
import { formatPersonalFieldsSummary } from "../components/game/personalGameFields";
import { formatCommunityRating } from "../components/game/communityRating";
import { formatDownloadBytes } from "../utils/downloadProgress";

const secondaryActionSx = {
  borderRadius: 2,
  minWidth: { xs: 48, sm: 64 },
  minHeight: 48,
  gap: 1,
  py: 1.6,
  textTransform: "none",
  fontWeight: 700,
};

const secondaryActionLabelSx = { display: { xs: "none", sm: "inline" } };

function isLocalPath(path) {
  if (!path) return false;
  return /^[a-zA-Z]:/.test(path) || path.startsWith("\\") || path.startsWith("/");
}

function getMediaSrc(url) {
  if (!url) return null;
  if (isLocalPath(url)) return convertFileSrc(url);
  return url;
}

export default function ImmersiveGameDetails({
  game,
  platformLabel,
  onBack,
  onLaunch,
  onToggleFavorite,
  onGameUpdate,
  rommToken,
  rommUrl,
  retroachievementsEnabled = false,
}) {
  const { colors } = useAppTheme();
  const { getProgress } = useRomDownloads();
  const romDl = getProgress(game.id);
  const [downloading, setDownloading] = useState(false);
  const isDownloading = downloading || Boolean(romDl);
  const downloadInFlightRef = useRef(false);
  const [downloadStatus, setDownloadStatus] = useState(null);
  const [justDownloaded, setJustDownloaded] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [actionStatus, setActionStatus] = useState(null);
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [collectionDialogOpen, setCollectionDialogOpen] = useState(false);
  const [collections, setCollections] = useState([]);
  const [comingSoon, setComingSoon] = useState({ open: false, title: "", detail: "" });
  const [ratingsDialogOpen, setRatingsDialogOpen] = useState(false);
  const savesSectionRef = useRef(null);

  const isRemoteOnly = (game.sync_state === "remote_only" || game.sync_state === "RemoteOnly") && !justDownloaded;
  const hasLocalFile = (game.local_file_path && game.local_file_path.length > 0) || justDownloaded;
  const isSynced = game.sync_state === "synced" || game.sync_state === "Synced";
  const isLocalGame = !game.romm_id && game.source !== "RomM";
  const canPlay = hasLocalFile || isSynced || isLocalGame || !isRemoteOnly;
  const canDownload = game.romm_id && rommToken && rommUrl;
  const downloadSize = formatDownloadBytes(game.file_size_bytes);

  const screenshots = Array.isArray(game.screenshot_paths) ? game.screenshot_paths : [];

  async function handleDownloadRom() {
    if (downloadInFlightRef.current || isDownloading || !rommToken || !rommUrl) return;
    downloadInFlightRef.current = true;
    try {
      setDownloading(true);
      setDownloadStatus(null);
      await invoke("download_rom", {
        gameId: game.id,
        serverUrl: rommUrl,
        token: rommToken,
      });
      setJustDownloaded(true);
      setDownloadStatus({ type: "success", message: "Downloaded! Ready to play." });
      if (onGameUpdate) onGameUpdate(game.id);
    } catch (err) {
      setDownloadStatus({ type: "error", message: err.message || String(err) });
    } finally {
      downloadInFlightRef.current = false;
      setDownloading(false);
    }
  }

  async function handleDeleteDownload() {
    try {
      setDeleteDialogOpen(false);
      setActionStatus({ type: "info", message: "Deleting ROM..." });
      await invoke("delete_local_rom", { gameId: game.id });
      setActionStatus({ type: "success", message: "ROM deleted successfully" });
      setJustDownloaded(false);
      if (onGameUpdate) onGameUpdate(game.id);
    } catch (err) {
      setActionStatus({ type: "error", message: err.message || String(err) });
    }
  }

  async function handleRefreshMetadata() {
    if (!rommToken || !rommUrl || !game.romm_id) return;
    try {
      setMenuAnchor(null);
      setRefreshing(true);
      await invoke("refresh_game_metadata", {
        gameId: game.id,
        serverUrl: rommUrl,
        token: rommToken,
      });
      if (onGameUpdate) onGameUpdate(game.id);
    } catch (err) {
      setActionStatus({ type: "error", message: err.message || String(err) });
    } finally {
      setRefreshing(false);
    }
  }

  async function handleHideGame() {
    try {
      setMenuAnchor(null);
      await invoke("toggle_game_hidden", { gameId: game.id });
      if (onGameUpdate) onGameUpdate(game.id);
      setTimeout(() => onBack(), 800);
    } catch (err) {
      setActionStatus({ type: "error", message: err.message || String(err) });
    }
  }

  async function handleOpenLocation() {
    try {
      setMenuAnchor(null);
      await invoke("open_rom_location", { gameId: game.id });
    } catch (err) {
      setActionStatus({ type: "error", message: err.message || String(err) });
    }
  }

  function scrollToSaves() {
    setMenuAnchor(null);
    savesSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function openAddToCollection() {
    setMenuAnchor(null);
    try {
      const cols = await invoke("get_collections");
      setCollections(cols);
      setCollectionDialogOpen(true);
    } catch (err) {
      setActionStatus({ type: "error", message: err.message || String(err) });
    }
  }

  async function handlePickCollection(collectionId) {
    try {
      await invoke("add_game_to_collection", { collectionId, gameId: game.id });
      setActionStatus({ type: "success", message: "Added to collection." });
    } catch (err) {
      setActionStatus({ type: "error", message: err.message || String(err) });
    }
  }

  const communityRating = formatCommunityRating(game);
  const favoriteAction = game.is_favorite ? "Unfavorite" : "Favorite";

  return (
    <Box
      sx={{
        flex: 1,
        minHeight: 0,
        overflowY: "auto",
        overflowX: "hidden",
        overscrollBehavior: "contain",
        p: { xs: 2, sm: 5 },
        bgcolor: "background.default",
        backgroundImage: `radial-gradient(1000px 380px at 10% -5%, ${alpha(colors.primary, 0.12)} 0%, transparent 52%),
          radial-gradient(800px 320px at 92% 5%, ${alpha(colors.primaryLight, 0.07)} 0%, transparent 48%)`,
      }}
    >
      <Button
        data-argosy-sound="back"
        startIcon={<ArrowBackIcon />}
        onClick={onBack}
        color="inherit"
        sx={{ mb: 3, borderRadius: 2, px: 2.5, textTransform: "none", fontWeight: 700 }}
      >
        Back
      </Button>

      <GameScreenshotsSection
        urls={screenshots}
        getMediaSrc={getMediaSrc}
        isRommGame={Boolean(game.romm_id)}
      />

      <Paper
        elevation={0}
        sx={(t) => ({
          borderRadius: 3,
          overflow: "hidden",
          bgcolor: t.palette.mode === "dark" ? alpha(t.palette.background.paper, 0.98) : t.palette.background.paper,
          boxShadow: `0 20px 56px ${alpha("#000", t.palette.mode === "dark" ? 0.55 : 0.12)}`,
          border: `1px solid ${t.palette.divider}`,
        })}
      >
        <Box
          sx={{
            containerType: "inline-size",
            p: { xs: 2, sm: 4 },
            background: `radial-gradient(1200px 500px at 15% 0%, ${alpha(colors.primary, 0.22)} 0%, transparent 55%),
              radial-gradient(900px 450px at 85% 10%, ${alpha(colors.primaryLight, 0.14)} 0%, transparent 58%)`,
          }}
        >
          <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 2, flexWrap: "wrap" }} justifyContent="space-between">
            <Stack direction="row" spacing={2} useFlexGap alignItems="center" sx={{ flexWrap: "wrap", minWidth: 0, maxWidth: "100%" }}>
              {platformLabel ? (
                <Chip
                  label={platformLabel}
                  sx={{
                    ...gameDetailPlatformChipSx,
                    fontWeight: 900,
                    bgcolor: "rgba(255,255,255,0.08)",
                    color: "#fff",
                  }}
                />
              ) : null}
              {game.is_favorite ? (
                <Chip
                  label="Favorite"
                  sx={{
                    fontWeight: 900,
                    bgcolor: "rgba(239,68,68,0.18)",
                    color: "#fff",
                  }}
                />
              ) : null}
            </Stack>
            <IconButton color="inherit" onClick={(e) => setMenuAnchor(e.currentTarget)} aria-label="More options">
              <MoreVertIcon />
            </IconButton>
            <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={() => setMenuAnchor(null)}>
              {game.romm_id && rommToken && rommUrl && (
                <MenuItem onClick={scrollToSaves}>
                  <ListItemIcon>
                    <SaveIcon fontSize="small" />
                  </ListItemIcon>
                  <ListItemText primary="Manage cached saves" secondary="RomM cloud saves" secondaryTypographyProps={{ variant: "caption" }} />
                </MenuItem>
              )}
              <MenuItem
                onClick={() => {
                  setMenuAnchor(null);
                  setRatingsDialogOpen(true);
                }}
              >
                <ListItemIcon>
                  <StarOutlineIcon fontSize="small" />
                </ListItemIcon>
                <ListItemText primary="Ratings & status" secondary={formatPersonalFieldsSummary(game)} secondaryTypographyProps={{ variant: "caption" }} />
              </MenuItem>
              <MenuItem
                onClick={() => {
                  setMenuAnchor(null);
                  setComingSoon({
                    open: true,
                    title: "Change emulator",
                    detail: "Use Settings → Emulators (platform defaults column) until per-game overrides exist.",
                  });
                }}
              >
                <ListItemIcon>
                  <SportsEsportsIcon fontSize="small" />
                </ListItemIcon>
                <ListItemText primary="Change emulator" secondary="From Settings" secondaryTypographyProps={{ variant: "caption" }} />
              </MenuItem>
              <MenuItem
                onClick={() => {
                  setMenuAnchor(null);
                  setComingSoon({
                    open: true,
                    title: "Change core",
                    detail: "Install cores from Settings → Emulators.",
                  });
                }}
              >
                <ListItemIcon>
                  <MemoryIcon fontSize="small" />
                </ListItemIcon>
                <ListItemText primary="Change core" secondary="RetroArch" secondaryTypographyProps={{ variant: "caption" }} />
              </MenuItem>
              <MenuItem
                onClick={() => {
                  setMenuAnchor(null);
                  setComingSoon({ open: true, title: "Updates / DLC", detail: "Not wired yet." });
                }}
              >
                <ListItemIcon>
                  <SystemUpdateIcon fontSize="small" />
                </ListItemIcon>
                <ListItemText primary="Updates / DLC" secondary="Coming soon" secondaryTypographyProps={{ variant: "caption" }} />
              </MenuItem>
              <MenuItem
                onClick={() => {
                  setMenuAnchor(null);
                  setComingSoon({ open: true, title: "Select disc", detail: "Multi-disc support planned." });
                }}
              >
                <ListItemIcon>
                  <AlbumIcon fontSize="small" />
                </ListItemIcon>
                <ListItemText primary="Select disc" secondary="Coming soon" secondaryTypographyProps={{ variant: "caption" }} />
              </MenuItem>
              <MenuItem
                onClick={() => {
                  setMenuAnchor(null);
                  setComingSoon({ open: true, title: "Select variant", detail: "ROM variants planned." });
                }}
              >
                <ListItemIcon>
                  <SwapHorizIcon fontSize="small" />
                </ListItemIcon>
                <ListItemText primary="Select variant" secondary="Coming soon" secondaryTypographyProps={{ variant: "caption" }} />
              </MenuItem>
              <MenuItem disabled>
                <ListItemIcon>
                  <TagIcon fontSize="small" />
                </ListItemIcon>
                <ListItemText primary="Title ID" secondary="Not available" secondaryTypographyProps={{ variant: "caption" }} />
              </MenuItem>
              <MenuItem onClick={openAddToCollection}>
                <ListItemIcon>
                  <FolderSpecialIcon fontSize="small" />
                </ListItemIcon>
                <ListItemText primary="Add to collection" secondary="Manual collections" secondaryTypographyProps={{ variant: "caption" }} />
              </MenuItem>
              {game.romm_id && rommToken && rommUrl && (
                <MenuItem onClick={handleRefreshMetadata} disabled={refreshing}>
                  <ListItemIcon>
                    <RefreshIcon fontSize="small" />
                  </ListItemIcon>
                  <ListItemText
                    primary={refreshing ? "Refreshing..." : "Refresh game data"}
                    secondary="From RomM"
                    secondaryTypographyProps={{ variant: "caption" }}
                  />
                </MenuItem>
              )}
              <Divider />
              {hasLocalFile && (
                <MenuItem onClick={handleOpenLocation}>
                  <ListItemIcon>
                    <FolderOpenIcon fontSize="small" />
                  </ListItemIcon>
                  <ListItemText primary="Open ROM Location" />
                </MenuItem>
              )}
              <MenuItem onClick={handleHideGame}>
                <ListItemIcon>
                  <VisibilityOffIcon fontSize="small" />
                </ListItemIcon>
                <ListItemText primary="Hide Game" />
              </MenuItem>
              {hasLocalFile && (
                <MenuItem onClick={() => { setMenuAnchor(null); setDeleteDialogOpen(true); }} sx={{ color: "error.main" }}>
                  <ListItemIcon>
                    <DeleteIcon fontSize="small" color="error" />
                  </ListItemIcon>
                  <ListItemText primary="Delete Download" />
                </MenuItem>
              )}
            </Menu>
          </Stack>

          <Typography variant="h3" sx={{ ...gameDetailHeadingSx, fontWeight: 800, letterSpacing: "-0.5px", mb: 1, color: "text.primary" }}>
            <GameTitleText title={game.name} />
          </Typography>
          {communityRating && (
            <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mb: 1.5 }}>
              <StarOutlineIcon fontSize="small" sx={{ opacity: 0.7, color: "text.secondary" }} />
              <Typography variant="body2" color="text.secondary">
                Community rating {communityRating}
              </Typography>
            </Stack>
          )}
          <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 1100, lineHeight: 1.8 }}>
            {game.summary || "No description available."}
          </Typography>

          <Divider sx={{ my: 3, opacity: 0.12 }} />

          <GameAchievementsSection
            gameName={game.name}
            rommId={game.romm_id}
            rommUrl={rommUrl}
            rommToken={rommToken}
            retroAchievementsEnabled={retroachievementsEnabled}
          />

          <Divider sx={{ my: 3, opacity: 0.12 }} />

          {isDownloading && (
            <Box sx={{ mb: 2 }}>
              {romDl?.percent != null ? (
                <LinearProgress color="secondary" variant="determinate" value={romDl.percent} sx={{ borderRadius: 2 }} />
              ) : (
                <LinearProgress color="secondary" sx={{ borderRadius: 2 }} />
              )}
              {romDl ? (
                <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>
                  {formatDownloadLabel({ ...romDl, percent: null })}
                </Typography>
              ) : null}
            </Box>
          )}
          {downloadStatus && (
            <Alert severity={downloadStatus.type} sx={{ mb: 2 }} onClose={() => setDownloadStatus(null)}>
              {downloadStatus.message}
            </Alert>
          )}
          {actionStatus && (
            <Alert severity={actionStatus.type} sx={{ mb: 2 }} onClose={() => setActionStatus(null)}>
              {actionStatus.message}
            </Alert>
          )}

          <Stack direction="row" spacing={{ xs: 1, sm: 2 }} useFlexGap sx={{ flexWrap: "wrap" }}>
            {canPlay && (
              <Button
                variant="contained"
                size="large"
                startIcon={<PlayArrowIcon />}
                onClick={() => onLaunch(game.id)}
                sx={{ borderRadius: 2, px: { xs: 2, sm: 4 }, py: 1.6, fontSize: "1.05rem", textTransform: "none", fontWeight: 700 }}
              >
                Play
              </Button>
            )}

            {game.romm_id && !canPlay && (
              <Tooltip title={!rommToken || !rommUrl ? "Connect to RomM server in Settings to download" : ""} arrow>
                <span>
                  <Button
                    variant="contained"
                    size="large"
                    startIcon={isDownloading ? null : <CloudDownloadIcon />}
                    onClick={handleDownloadRom}
                    disabled={isDownloading || !rommToken || !rommUrl}
                    sx={{ borderRadius: 2, px: { xs: 2, sm: 4 }, py: 1.6, fontSize: "1.05rem", textTransform: "none", fontWeight: 700 }}
                  >
                    <GameDownloadButtonLabel action="Download" isDownloading={isDownloading} percent={romDl?.percent} size={downloadSize} />
                  </Button>
                </span>
              </Tooltip>
            )}

            {canDownload && canPlay && (
              <Button
                variant="outlined"
                size="large"
                startIcon={isDownloading ? null : <CloudDownloadIcon />}
                onClick={handleDownloadRom}
                disabled={isDownloading}
                sx={{ borderRadius: 2, px: { xs: 2, sm: 3 }, py: 1.6, textTransform: "none", fontWeight: 700 }}
              >
                <GameDownloadButtonLabel action="Re-download" isDownloading={isDownloading} percent={romDl?.percent} size={downloadSize} />
              </Button>
            )}

            <Button
              variant="outlined"
              size="large"
              aria-label={favoriteAction}
              title={favoriteAction}
              onClick={() => onToggleFavorite(game.id)}
              sx={{ ...secondaryActionSx, px: { xs: 1, sm: 4 }, fontSize: "1.05rem" }}
            >
              {game.is_favorite ? <FavoriteIcon fontSize="small" /> : <FavoriteBorderIcon fontSize="small" />}
              <Box component="span" sx={secondaryActionLabelSx}>{favoriteAction}</Box>
            </Button>

            {hasLocalFile && (
              <Button
                variant="outlined"
                size="large"
                color="error"
                aria-label="Delete download"
                title="Delete download"
                onClick={() => setDeleteDialogOpen(true)}
                sx={{ ...secondaryActionSx, px: { xs: 1, sm: 3 } }}
              >
                <DeleteIcon fontSize="small" />
                <Box component="span" sx={secondaryActionLabelSx}>Delete</Box>
              </Button>
            )}
          </Stack>

          {game.romm_id && rommToken && rommUrl ? (
            <Box ref={savesSectionRef} sx={{ mt: 4 }}>
              <Divider sx={{ mb: 2, opacity: 0.12 }} />
              <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>
                Saves (RomM)
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Use <strong>Manage cached saves</strong> in the menu above to jump here when cloud saves are configured on the server.
              </Typography>
            </Box>
          ) : null}
        </Box>
      </Paper>

      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Delete Downloaded ROM?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            This will delete the local ROM file for "{game.name}".
            {game.romm_id
              ? " The game will remain in your library (from RomM) and can be re-downloaded."
              : " This will remove the game from your library completely."}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleDeleteDownload} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      <CollectionPickerDialog
        open={collectionDialogOpen}
        onClose={() => setCollectionDialogOpen(false)}
        collections={collections}
        onPick={handlePickCollection}
        gameName={game.name}
      />

      <PersonalGameFieldsDialog
        open={ratingsDialogOpen}
        game={game}
        onClose={() => setRatingsDialogOpen(false)}
        onSaved={() => onGameUpdate?.(game.id)}
      />

      <Dialog open={comingSoon.open} onClose={() => setComingSoon((s) => ({ ...s, open: false }))}>
        <DialogTitle>{comingSoon.title}</DialogTitle>
        <DialogContent>
          <DialogContentText>{comingSoon.detail}</DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setComingSoon((s) => ({ ...s, open: false }))} variant="contained">
            OK
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
