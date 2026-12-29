import { useState, useEffect, useRef } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import Paper from "@mui/material/Paper";
import Alert from "@mui/material/Alert";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemText from "@mui/material/ListItemText";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemButton from "@mui/material/ListItemButton";
import LinearProgress from "@mui/material/LinearProgress";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import CircularProgress from "@mui/material/CircularProgress";
import Collapse from "@mui/material/Collapse";
import Switch from "@mui/material/Switch";
import FormControlLabel from "@mui/material/FormControlLabel";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import CloudIcon from "@mui/icons-material/Cloud";
import SportsEsportsIcon from "@mui/icons-material/SportsEsports";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import DownloadIcon from "@mui/icons-material/Download";
import CloudDownloadIcon from "@mui/icons-material/CloudDownload";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import RefreshIcon from "@mui/icons-material/Refresh";
import MemoryIcon from "@mui/icons-material/Memory";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import FolderOpenIcon from "@mui/icons-material/FolderOpen";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import DeleteIcon from "@mui/icons-material/Delete";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Select from "@mui/material/Select";
import Slider from "@mui/material/Slider";
import FormControl from "@mui/material/FormControl";
import FormLabel from "@mui/material/FormLabel";
import RadioGroup from "@mui/material/RadioGroup";
import Radio from "@mui/material/Radio";
import InputLabel from "@mui/material/InputLabel";
import TuneIcon from "@mui/icons-material/Tune";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import VpnKeyIcon from "@mui/icons-material/VpnKey";
import PaletteIcon from "@mui/icons-material/Palette";
import DesktopWindowsIcon from "@mui/icons-material/DesktopWindows";
import SystemUpdateIcon from "@mui/icons-material/SystemUpdate";
import StorageIcon from "@mui/icons-material/Storage";
import RomDownloadValidation from "./RomDownloadValidation";
import DriveFileMoveIcon from "@mui/icons-material/DriveFileMove";
import VolumeUpIcon from "@mui/icons-material/VolumeUp";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { open as shellOpen } from "@tauri-apps/plugin-shell";
import { useAppTheme } from "../ThemeContext";
import { useUiSounds } from "../UiSoundsContext";
import AccentHueSlider from "./AccentHueSlider";
import BiosSettings from "./BiosSettings";
import { open } from "@tauri-apps/plugin-dialog";
import normalizeUrl from "../utils/normalizeUrl";
import {
  AMBIENT_VOLUME_MAX,
  normalizeAmbientVolume,
} from "../utils/audioVolume";
import { tauriDragRegionProps, tauriDragRegionSx, tauriNoDragProps, tauriNoDragSx } from "../utils/isTauri";
import { formatDownloadLabel, useRomDownloads } from "../RomDownloadsContext";
import {
  coverAspectRatioCss,
  coverAppearanceConfig,
  coverFrameShadow,
  normalizeCoverAppearance,
  platformBadgeSx,
} from "../utils/coverAppearance";
import { normalizeUiScale } from "../utils/uiScale";
import { DEFAULT_LIBRARY_GRID_COLUMNS, normalizeLibraryGridColumns } from "../utils/libraryDensity";
import {
  semanticSurfaceColor,
  subtleSurfaceColor,
  themedSurfaceGradient,
} from "../utils/themeSurfaces";

/** Full-width cards in the scroll column (avoids uneven widths after flex/scroll changes). */
const SETTINGS_CARD_SX = {
  p: 3,
  mb: 3,
  borderRadius: 3,
  width: "100%",
  maxWidth: "100%",
  boxSizing: "border-box",
};
const SETTINGS_CARD_GRADIENT_SX = {
  ...SETTINGS_CARD_SX,
  background: themedSurfaceGradient,
};

/** Human-friendly name for a libretro DLL (e.g. `mgba_libretro.dll` → "mgba"). */
function formatLibretroDllLabel(dll) {
  if (!dll || typeof dll !== "string") return "";
  return dll.replace(/_libretro\.dll$/i, "").replace(/_/g, " ");
}

function formatStorageBytes(bytes) {
  const value = Number(bytes || 0);
  if (value < 1024) return `${value} B`;
  if (value < 1024 ** 2) return `${(value / 1024).toFixed(1)} KB`;
  if (value < 1024 ** 3) return `${(value / 1024 ** 2).toFixed(1)} MB`;
  return `${(value / 1024 ** 3).toFixed(2)} GB`;
}

const SETTINGS_SECTIONS = [
  { id: "general", label: "General", Icon: DesktopWindowsIcon },
  { id: "appearance", label: "Appearance", Icon: PaletteIcon },
  { id: "sound", label: "Sound", Icon: VolumeUpIcon },
  { id: "romm", label: "RomM", Icon: CloudIcon },
  { id: "library", label: "Storage", Icon: StorageIcon },
  { id: "bios", label: "BIOS", Icon: MemoryIcon },
  { id: "emulators", label: "Emulators", Icon: SportsEsportsIcon },
  { id: "integrations", label: "Integrations", Icon: EmojiEventsIcon },
  { id: "updates", label: "Updates", Icon: SystemUpdateIcon },
];

function normalizeSettingsSection(section) {
  if (!section || typeof section !== "string") return "general";
  return SETTINGS_SECTIONS.some((s) => s.id === section) ? section : "general";
}

export default function Settings({
  onBack,
  rommToken,
  rommUrl: rommUrlProp,
  onRommConnect,
  onRommDisconnect = null,
  onLibraryChange,
  onOpenSyncMonitor = null,
  onImmersiveModeChange = null,
  onFullscreenChange = null,
  initialSection = "general",
}) {
  const { activeCount: activeRomDownloadCount } = useRomDownloads();
  const [config, setConfig] = useState(null);
  const [rommUrl, setRommUrl] = useState(rommUrlProp || "");
  const [rommDirectToken, setRommDirectToken] = useState("");
  const [rommDeviceName, setRommDeviceName] = useState("");
  const [rommAuthMode, setRommAuthMode] = useState("pairing");
  const [rommPairing, setRommPairing] = useState(null);
  const pairingAttemptRef = useRef(0);
  const [rommSessionSaved, setRommSessionSaved] = useState(false);
  const [rommConnectionStatus, setRommConnectionStatus] = useState(
    rommUrlProp && rommToken ? "checking" : "not-configured"
  );
  const [rommStatus, setRommStatus] = useState(null);
  const [retroarchCloudSync, setRetroarchCloudSync] = useState(null);
  const [retroarchCloudUsername, setRetroarchCloudUsername] = useState("");
  const [retroarchCloudPassword, setRetroarchCloudPassword] = useState("");
  const [retroarchCloudBusy, setRetroarchCloudBusy] = useState(false);
  const [retroarchCloudMessage, setRetroarchCloudMessage] = useState(null);
  const [scanMessage, setScanMessage] = useState(null);
  const [emulators, setEmulators] = useState([]);
  /** platform_id → default libretro DLL from backend (for RetroArch menu labels). */
  const [retroarchCoreDllByPlatform, setRetroarchCoreDllByPlatform] = useState({});
  /** Platforms where the mapped RetroArch core exists on disk (see `retroarch_cores`). */
  const [retroarchCoreReadyPlatformIds, setRetroarchCoreReadyPlatformIds] = useState([]);
  /** Known installed libretro DLL choices in backend preference order. */
  const [installedRetroarchCoresByPlatform, setInstalledRetroarchCoresByPlatform] = useState({});
  /** User-selected libretro DLL per platform; absent means backend preference order. */
  const [platformRetroarchCoreOverrides, setPlatformRetroarchCoreOverrides] = useState({});
  /** Per-emulator install progress (`emulator_id` → phase + optional bytes); allows parallel installs. */
  const [emuInstallProgress, setEmuInstallProgress] = useState({});
  const emuDownloadInflightRef = useRef(new Set());
  const [missingCores, setMissingCores] = useState([]);
  const [downloadingCore, setDownloadingCore] = useState(null);
  const [retroarchCoreUpdates, setRetroarchCoreUpdates] = useState([]);
  const [coreUpdateCheckBusy, setCoreUpdateCheckBusy] = useState(false);
  const [emuMessage, setEmuMessage] = useState(null);
  const [emuMenuAnchor, setEmuMenuAnchor] = useState(null);
  const [selectedEmu, setSelectedEmu] = useState(null);
  const [expandedEmu, setExpandedEmu] = useState(null);
  
  // Hidden games state
  const [hiddenGames, setHiddenGames] = useState([]);
  const [hiddenDialogOpen, setHiddenDialogOpen] = useState(false);
  const [hiddenLoading, setHiddenLoading] = useState(false);
  
  // Library directory state
  const [romsDirectory, setRomsDirectory] = useState("");
  const [storageOverview, setStorageOverview] = useState(null);
  const [storageLoading, setStorageLoading] = useState(false);
  const [storageChangeBusy, setStorageChangeBusy] = useState(false);
  const [pendingRomsDirectory, setPendingRomsDirectory] = useState("");
  const [storageMigrationDialogOpen, setStorageMigrationDialogOpen] = useState(false);
  
  // Platform default emulators
  const [platformDefaults, setPlatformDefaults] = useState({});
  const [platforms, setPlatforms] = useState([]);
  
  // UI Mode flags: Desktop (default) vs Immersive mode (`display.big_picture` in config)
  const [immersiveModeEnabled, setImmersiveModeEnabled] = useState(false);
  const [fullscreenEnabled, setFullscreenEnabled] = useState(false);
  const [retroachievementsEnabled, setRetroachievementsEnabled] = useState(false);
  const [raLogin, setRaLogin] = useState(null);
  const [raUsername, setRaUsername] = useState("");
  const [raPassword, setRaPassword] = useState("");
  const [raLoginBusy, setRaLoginBusy] = useState(false);
  const [raLoginMessage, setRaLoginMessage] = useState(null);
  const [libraryGridColumns, setLibraryGridColumns] = useState(DEFAULT_LIBRARY_GRID_COLUMNS);
  
  // Theme/Appearance settings from context
  const {
    themeMode,
    setThemeMode,
    accentHue,
    setAccentHue,
    secondaryAccentHue,
    setSecondaryAccentHue,
    uiScale,
    setUiScale,
    colors,
    coverAppearance,
    setCoverAppearance,
  } = useAppTheme();
  const {
    uiSoundsEnabled,
    uiSoundsVolume,
    setUiSoundsEnabled,
    setUiSoundsVolume,
    refreshUiSoundsFromConfig,
  } = useUiSounds();
  const [ambientEnabled, setAmbientEnabled] = useState(false);
  const [ambientVolume, setAmbientVolume] = useState(35);
  const [ambientPath, setAmbientPath] = useState(null);
  const [ambientIsFolder, setAmbientIsFolder] = useState(false);
  const [ambientShuffle, setAmbientShuffle] = useState(false);
  const [settingsSection, setSettingsSection] = useState(() =>
    normalizeSettingsSection(initialSection)
  );
  const [appVersion, setAppVersion] = useState("");
  const [rommServerVersion, setRommServerVersion] = useState("");
  const [checkOnStartup, setCheckOnStartup] = useState(true);
  const [autoUpdateEnabled, setAutoUpdateEnabled] = useState(false);
  const [updateChannel, setUpdateChannel] = useState("stable");
  const [updateCheckLoading, setUpdateCheckLoading] = useState(false);
  const [updateCheckResult, setUpdateCheckResult] = useState(null);
  const [updateMessage, setUpdateMessage] = useState(null);
  const [signedUpdateInstalling, setSignedUpdateInstalling] = useState(false);
  const [prereleaseLeaveDialogOpen, setPrereleaseLeaveDialogOpen] = useState(false);
  /** Which pre-release channel the user is leaving (`nightly` | `beta`) — drives dialog copy. */
  const [leavingPrereleaseChannel, setLeavingPrereleaseChannel] = useState(null);
  const [pendingChannel, setPendingChannel] = useState("stable");

  useEffect(() => {
    loadConfig();
    loadRetroarchCloudSync();
    loadRetroAchievementsLogin();
    loadEmulators();
    loadMissingCores();
    loadPlatformDefaults();
    loadPlatforms();
  }, []);

  useEffect(() => {
    let cancelled = false;
    const unlisteners = [];

    (async () => {
      const safeListen = async (event, handler) => {
        const unlisten = await listen(event, handler);
        if (cancelled) {
          unlisten();
          return;
        }
        unlisteners.push(unlisten);
      };

      await safeListen("emulator-download-started", (event) => {
        const { emulator_id, filename } = event.payload;
        setEmuInstallProgress((prev) => ({
          ...prev,
          [emulator_id]: {
            phase: "download",
            downloaded: 0,
            total: null,
            percent: null,
            filename: filename || "",
          },
        }));
      });

      await safeListen("emulator-download-progress", (event) => {
        const { emulator_id, phase, downloaded, total, percent } = event.payload;
        setEmuInstallProgress((prev) => {
          const cur = prev[emulator_id] || {};
          return {
            ...prev,
            [emulator_id]: {
              ...cur,
              phase: phase === "extract" ? "extract" : "download",
              downloaded: typeof downloaded === "number" ? downloaded : cur.downloaded ?? 0,
              total,
              percent,
            },
          };
        });
      });

      await safeListen("emulator-download-complete", (event) => {
        const { emulator_id } = event.payload;
        setEmuInstallProgress((prev) => {
          const next = { ...prev };
          delete next[emulator_id];
          return next;
        });
      });

      await safeListen("emulator-download-error", (event) => {
        const { emulator_id } = event.payload;
        setEmuInstallProgress((prev) => {
          const next = { ...prev };
          delete next[emulator_id];
          return next;
        });
      });
    })();

    return () => {
      cancelled = true;
      unlisteners.forEach((u) => u());
    };
  }, []);

  /** Drop platform default RetroArch when the mapped core DLL is missing (avoids orphan config). */
  useEffect(() => {
    const toClear = Object.entries(platformDefaults).filter(
      ([pid, eid]) => eid === "retroarch" && !retroarchCoreReadyPlatformIds.includes(pid),
    );
    if (toClear.length === 0) return;
    let cancelled = false;
    (async () => {
      for (const [platformId] of toClear) {
        try {
          await invoke("set_platform_default_emulator", { platformId, emulatorId: null });
          if (!cancelled) {
            setPlatformDefaults((prev) => {
              const next = { ...prev };
              delete next[platformId];
              return next;
            });
          }
        } catch {
          /* ignore */
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [platformDefaults, retroarchCoreReadyPlatformIds]);

  useEffect(() => {
    invoke("get_app_version")
      .then((v) => setAppVersion(String(v)))
      .catch(() => setAppVersion(""));
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (rommConnectionStatus !== "online" || !rommUrl) {
      setRommServerVersion("");
      return undefined;
    }

    invoke("get_romm_server_version", { serverUrl: rommUrl })
      .then((version) => {
        if (!cancelled) setRommServerVersion(String(version || ""));
      })
      .catch(() => {
        if (!cancelled) setRommServerVersion("");
      });

    return () => {
      cancelled = true;
    };
  }, [rommConnectionStatus, rommUrl]);

  useEffect(() => {
    invoke("get_default_romm_device_name")
      .then((name) => setRommDeviceName(String(name || "Windows PC")))
      .catch(() => setRommDeviceName("Windows PC"));
  }, []);

  useEffect(() => () => {
    pairingAttemptRef.current += 1;
  }, []);

  useEffect(() => {
    let cancelled = false;

    const checkConnection = async () => {
      if (!rommUrl || !rommToken) {
        if (!cancelled) setRommConnectionStatus("not-configured");
        return;
      }
      if (!cancelled) setRommConnectionStatus("checking");
      try {
        const status = await invoke("check_romm_connection", { serverUrl: rommUrl, token: rommToken });
        if (cancelled) return;
        if (status === "unauthorized") {
          await invoke("disconnect_romm");
          if (cancelled) return;
          setRommSessionSaved(false);
          setRommConnectionStatus("not-configured");
          setRommDirectToken("");
          onRommDisconnect?.();
          setRommStatus({
            type: "info",
            message: "RomM no longer accepts this session, so Wingosy disconnected automatically.",
          });
          return;
        }
        setRommConnectionStatus(status === "online" ? "online" : status === "not-configured" ? "not-configured" : "offline");
      } catch {
        if (!cancelled) setRommConnectionStatus("offline");
      }
    };

    checkConnection();
    const timer = window.setInterval(checkConnection, 30000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [rommUrl, rommToken]);

  async function loadConfig() {
    try {
      const cfg = await invoke("get_config");
      setConfig(cfg);
      setRommUrl(cfg.romm?.server_url || rommUrlProp || "");
      if (cfg.romm?.auth_method === "token" || cfg.romm?.auth_method === "pairing") {
        setRommAuthMode(cfg.romm.auth_method);
      }
      invoke("has_saved_romm_session")
        .then((saved) => setRommSessionSaved(Boolean(saved)))
        .catch(() => setRommSessionSaved(false));
      setRomsDirectory(cfg.library?.roms_directory || "");
      setImmersiveModeEnabled(Boolean(cfg.display?.big_picture));
      setFullscreenEnabled(Boolean(cfg.display?.fullscreen));
      setRetroachievementsEnabled(Boolean(cfg.display?.retroachievements_enabled));
      setLibraryGridColumns(normalizeLibraryGridColumns(cfg.display?.grid_columns));
      setCheckOnStartup(cfg.updater?.check_on_startup !== false);
      const auto = Boolean(cfg.updater?.auto_update_enabled);
      setAutoUpdateEnabled(auto);
      let ch = cfg.updater?.channel;
      if (ch !== "nightly" && ch !== "beta") ch = "stable";
      setUpdateChannel(ch);
      const a = cfg.audio || {};
      setAmbientEnabled(Boolean(a.ambient_enabled));
      setAmbientVolume(normalizeAmbientVolume(a.ambient_volume));
      setAmbientPath(a.ambient_path || null);
      setAmbientIsFolder(Boolean(a.ambient_is_folder));
      setAmbientShuffle(Boolean(a.ambient_shuffle));
      refreshUiSoundsFromConfig(cfg);
      loadStorageOverview();
    } catch {}
  }

  async function loadStorageOverview() {
    setStorageLoading(true);
    try {
      const overview = await invoke("get_storage_overview");
      setStorageOverview(overview);
      setRomsDirectory(overview.roms_directory || "");
    } catch (err) {
      console.error("Failed to load storage overview:", err);
    } finally {
      setStorageLoading(false);
    }
  }

  async function applyUpdateChannel(nextChannel) {
    try {
      const cfg = config || (await invoke("get_config"));
      cfg.updater = cfg.updater || {};
      cfg.updater.channel = nextChannel;
      await invoke("save_config", { config: cfg });
      setConfig(cfg);
      setUpdateChannel(nextChannel);
    } catch {}
  }

  function requestChannelChange(nextChannel) {
    const leavingPre = updateChannel === "nightly" || updateChannel === "beta";
    if (leavingPre && nextChannel !== updateChannel) {
      setLeavingPrereleaseChannel(updateChannel);
      setPendingChannel(nextChannel);
      setPrereleaseLeaveDialogOpen(true);
      return;
    }
    applyUpdateChannel(nextChannel);
  }

  async function confirmPrereleaseLeave() {
    try {
      const cfg = config || (await invoke("get_config"));
      cfg.updater = cfg.updater || {};
      cfg.updater.channel = pendingChannel || "stable";
      await invoke("save_config", { config: cfg });
      setConfig(cfg);
      setUpdateChannel(pendingChannel || "stable");
    } catch {}
    setPrereleaseLeaveDialogOpen(false);
    setLeavingPrereleaseChannel(null);
    setPendingChannel("stable");
  }

  function cancelPrereleaseLeave() {
    setPrereleaseLeaveDialogOpen(false);
    setLeavingPrereleaseChannel(null);
    setPendingChannel("stable");
  }

  async function persistAutoUpdate(nextAuto) {
    try {
      const cfg = config || (await invoke("get_config"));
      cfg.updater = cfg.updater || {};
      cfg.updater.auto_update_enabled = nextAuto;
      await invoke("save_config", { config: cfg });
      setConfig(cfg);
      setAutoUpdateEnabled(nextAuto);
    } catch {}
  }

  async function handleCheckForUpdates() {
    setUpdateCheckLoading(true);
    setUpdateCheckResult(null);
    setUpdateMessage(null);
    try {
      const r = await invoke("check_for_app_update", { channel: updateChannel });
      setUpdateCheckResult(r);
    } catch (err) {
      setUpdateCheckResult({
        current_version: appVersion,
        error: err?.message || String(err),
        is_update_available: false,
        latest_version: null,
        release_url: null,
        signed_update_manifest_url: null,
        channel: updateChannel,
      });
    } finally {
      setUpdateCheckLoading(false);
    }
  }

  async function handleInstallSignedUpdateFromSettings() {
    if (!updateCheckResult?.signed_update_manifest_url || signedUpdateInstalling) return;
    setSignedUpdateInstalling(true);
    setUpdateMessage({ type: "info", message: "Downloading and installing update…" });
    let unlistenProgress = () => {};
    try {
      unlistenProgress = await listen("signed-updater-progress", (ev) => {
        const d = ev.payload?.downloaded;
        const t = ev.payload?.total;
        const label =
          d != null && t != null && t > 0
            ? `Downloading update… ${Math.min(100, Math.round((d / t) * 100))}%`
            : "Downloading update…";
        setUpdateMessage({ type: "info", message: label });
      });
    } catch {
      unlistenProgress = () => {};
    }
    try {
      await invoke("install_signed_app_update", { channel: updateChannel });
    } catch (err) {
      setUpdateMessage({ type: "error", message: err?.message || String(err) });
      setSignedUpdateInstalling(false);
    } finally {
      unlistenProgress();
    }
  }

  async function persistDisplayFlags(nextImmersive, nextFullscreen) {
    const cfg = config || (await invoke("get_config"));
    cfg.display = cfg.display || {};
    cfg.display.big_picture = Boolean(nextImmersive);
    cfg.display.fullscreen = Boolean(nextFullscreen);
    await invoke("save_config", { config: cfg });
    setConfig(cfg);
  }

  async function persistRetroachievements(next) {
    try {
      const cfg = config || (await invoke("get_config"));
      cfg.display = cfg.display || {};
      cfg.display.retroachievements_enabled = Boolean(next);
      await invoke("save_config", { config: cfg });
      setConfig(cfg);
      setRetroachievementsEnabled(Boolean(next));
    } catch (err) {
      console.error("Failed to save RetroAchievements preference:", err);
    }
  }

  async function persistCoverAppearance(patch) {
    const next = normalizeCoverAppearance({ ...coverAppearance, ...patch });
    setCoverAppearance(next);
    try {
      const cfg = await invoke("get_config");
      cfg.display = cfg.display || {};
      Object.assign(cfg.display, coverAppearanceConfig(next));
      await invoke("save_config", { config: cfg });
      setConfig(cfg);
    } catch (err) {
      console.error("Failed to save cover appearance:", err);
    }
  }

  async function persistUiScale(value) {
    const next = normalizeUiScale(value);
    setUiScale(next);
    try {
      const cfg = config || (await invoke("get_config"));
      cfg.display = cfg.display || {};
      cfg.display.ui_scale = next;
      await invoke("save_config", { config: cfg });
      setConfig(cfg);
    } catch (err) {
      console.error("Failed to save UI scale:", err);
    }
  }

  async function loadRetroAchievementsLogin() {
    try {
      setRaLogin(await invoke("get_retroachievements_login"));
    } catch (error) {
      setRaLoginMessage({ type: "error", message: error?.message || String(error) });
    }
  }

  async function handleRetroAchievementsLogin(event) {
    event.preventDefault();
    setRaLoginBusy(true);
    setRaLoginMessage(null);
    try {
      const status = await invoke("login_retroachievements", {
        username: raUsername.trim(),
        password: raPassword,
      });
      setRaLogin(status);
      setRaUsername("");
      setRaLoginMessage({
        type: status.retroarch_config ? "success" : "info",
        message: status.retroarch_config
          ? "Signed in and synced to RetroArch. All supported libretro cores use this account."
          : "Signed in. Start your configured RetroArch once, then sync the login here.",
      });
    } catch (error) {
      // Authentication may succeed even if an existing RetroArch config is
      // unwritable. Show the stored account so sync can be retried.
      await loadRetroAchievementsLogin();
      setRaLoginMessage({ type: "error", message: error?.message || String(error) });
    } finally {
      setRaPassword("");
      setRaLoginBusy(false);
    }
  }

  async function handleRetroAchievementsSync() {
    setRaLoginBusy(true);
    setRaLoginMessage(null);
    try {
      await invoke("sync_retroachievements_to_retroarch");
      await loadRetroAchievementsLogin();
      setRaLoginMessage({ type: "success", message: "RetroAchievements login synced to RetroArch." });
    } catch (error) {
      setRaLoginMessage({ type: "error", message: error?.message || String(error) });
    } finally {
      setRaLoginBusy(false);
    }
  }

  async function handleRetroAchievementsLogout() {
    setRaLoginBusy(true);
    setRaLoginMessage(null);
    try {
      await invoke("logout_retroachievements");
      setRaLogin(await invoke("get_retroachievements_login"));
      setRaLoginMessage({ type: "success", message: "Signed out and cleared the matching RetroArch login." });
    } catch (error) {
      setRaLoginMessage({ type: "error", message: error?.message || String(error) });
    } finally {
      setRaLoginBusy(false);
    }
  }

  async function persistUiSounds(next) {
    try {
      const cfg = config || (await invoke("get_config"));
      cfg.display = cfg.display || {};
      cfg.display.ui_sounds_enabled = Boolean(next);
      await invoke("save_config", { config: cfg });
      setConfig(cfg);
      setUiSoundsEnabled(Boolean(next));
      refreshUiSoundsFromConfig(cfg);
      onLibraryChange?.();
    } catch {}
  }

  async function persistUiSoundsVolume(vol) {
    try {
      const cfg = config || (await invoke("get_config"));
      cfg.audio = cfg.audio || {};
      cfg.audio.ui_sounds_volume = Math.min(100, Math.max(0, Math.round(vol)));
      await invoke("save_config", { config: cfg });
      setConfig(cfg);
      setUiSoundsVolume(cfg.audio.ui_sounds_volume);
      refreshUiSoundsFromConfig(cfg);
      onLibraryChange?.();
    } catch {}
  }

  async function persistAmbient(partial) {
    try {
      const cfg = config || (await invoke("get_config"));
      cfg.audio = { ...(cfg.audio || {}), ...partial };
      await invoke("save_config", { config: cfg });
      setConfig(cfg);
      const a = cfg.audio || {};
      if (typeof a.ambient_enabled === "boolean") setAmbientEnabled(a.ambient_enabled);
      if (typeof a.ambient_volume === "number") setAmbientVolume(normalizeAmbientVolume(a.ambient_volume));
      if (a.ambient_path === undefined) setAmbientPath(null);
      else if (a.ambient_path === null) setAmbientPath(null);
      else setAmbientPath(a.ambient_path);
      if (typeof a.ambient_is_folder === "boolean") setAmbientIsFolder(a.ambient_is_folder);
      if (typeof a.ambient_shuffle === "boolean") setAmbientShuffle(a.ambient_shuffle);
      refreshUiSoundsFromConfig(cfg);
      onLibraryChange?.();
    } catch {}
  }

  async function pickAmbientFile() {
    try {
      const sel = await open({
        multiple: false,
        filters: [{ name: "Audio", extensions: ["mp3", "ogg", "wav", "flac", "m4a", "opus"] }],
      });
      if (typeof sel !== "string" || !sel) return;
      await persistAmbient({
        ambient_path: sel,
        ambient_is_folder: false,
      });
    } catch {}
  }

  async function pickAmbientFolder() {
    try {
      const sel = await open({ directory: true, multiple: false });
      if (typeof sel !== "string" || !sel) return;
      await persistAmbient({
        ambient_path: sel,
        ambient_is_folder: true,
      });
    } catch {}
  }

  async function clearAmbientSource() {
    await persistAmbient({
      ambient_path: null,
      ambient_is_folder: false,
      ambient_shuffle: false,
      ambient_enabled: false,
    });
  }

  async function loadEmulators() {
    try {
      const [emus, raCores, coreReady, installedCoreChoices, coreOverrides] = await Promise.all([
        invoke("get_all_emulators"),
        invoke("get_retroarch_default_core_dlls"),
        invoke("get_platform_ids_with_installed_retroarch_core"),
        invoke("get_installed_retroarch_cores_by_platform"),
        invoke("get_platform_retroarch_core_overrides"),
      ]);
      setEmulators(emus);
      setRetroarchCoreDllByPlatform(raCores && typeof raCores === "object" ? raCores : {});
      setRetroarchCoreReadyPlatformIds(Array.isArray(coreReady) ? coreReady : []);
      setInstalledRetroarchCoresByPlatform(
        installedCoreChoices && typeof installedCoreChoices === "object" ? installedCoreChoices : {},
      );
      setPlatformRetroarchCoreOverrides(
        coreOverrides && typeof coreOverrides === "object" ? coreOverrides : {},
      );
    } catch (err) {
      console.error("Failed to load emulators:", err);
    }
  }

  async function loadMissingCores() {
    try {
      const [cores, coreReady] = await Promise.all([
        invoke("get_missing_cores"),
        invoke("get_platform_ids_with_installed_retroarch_core"),
      ]);
      setMissingCores(cores);
      setRetroarchCoreReadyPlatformIds(Array.isArray(coreReady) ? coreReady : []);
    } catch {}
  }

  async function loadPlatformDefaults() {
    try {
      const defaults = await invoke("get_platform_default_emulators");
      setPlatformDefaults(defaults || {});
    } catch {}
  }

  async function loadPlatforms() {
    try {
      const plats = await invoke("get_platforms_with_games");
      setPlatforms(plats);
    } catch {}
  }

  async function handleSetDefaultEmulator(platformId, emulatorId) {
    try {
      await invoke("set_platform_default_emulator", { 
        platformId, 
        emulatorId: emulatorId || null 
      });
      setPlatformDefaults(prev => {
        const next = { ...prev };
        if (emulatorId) {
          next[platformId] = emulatorId;
        } else {
          delete next[platformId];
        }
        return next;
      });
      setEmuMessage({ type: "success", message: `Default emulator updated for ${platformId.toUpperCase()}` });
    } catch (err) {
      setEmuMessage({ type: "error", message: err.message || String(err) });
    }
  }

  async function handleSetRetroarchCore(platformId, coreName) {
    try {
      const selected = coreName || null;
      await invoke("set_platform_retroarch_core", {
        platformId,
        coreName: selected,
      });
      setPlatformRetroarchCoreOverrides((prev) => {
        const next = { ...prev };
        if (selected) next[platformId] = selected;
        else delete next[platformId];
        return next;
      });
      setEmuMessage({ type: "success", message: `RetroArch core updated for ${platformId.toUpperCase()}` });
    } catch (err) {
      setEmuMessage({ type: "error", message: err.message || String(err) });
    }
  }

  async function handleConnectRomM() {
    if (rommSessionSaved) {
      setRommStatus({ type: "info", message: "Disconnect the current RomM session before changing authentication methods." });
      return;
    }
    if (rommAuthMode === "pairing") {
      await handleDevicePairing();
      return;
    }
    try {
      setRommStatus(null);
      const normalizedUrl = normalizeUrl(rommUrl);
      setRommUrl(normalizedUrl);
      
      if (rommAuthMode !== "token") {
        throw new Error("Use secure device pairing or a RomM client access token.");
      }
      const token = await invoke("connect_romm_with_token", {
        serverUrl: normalizedUrl,
        token: rommDirectToken.trim(),
        deviceName: rommDeviceName.trim() || null,
      });
      onRommConnect(normalizedUrl, token);
      setRommSessionSaved(true);
      setRommConnectionStatus("online");
      setRommDirectToken("");
      setRommStatus({ type: "success", message: "Connected! Click 'Sync Library' to pull your games." });
    } catch (err) {
      setRommStatus({ type: "error", message: err.message || String(err) });
    }
  }

  async function handleDisconnectRomM() {
    try {
      cancelDevicePairing();
      setRommStatus(null);
      await invoke("disconnect_romm");
      setRommSessionSaved(false);
      setRommConnectionStatus("not-configured");
      setRommDirectToken("");
      onRommDisconnect?.();
      setRommStatus({ type: "success", message: "Disconnected from RomM and removed the saved credential." });
    } catch (err) {
      setRommStatus({ type: "error", message: err?.message || String(err) });
    }
  }

  async function handleDevicePairing() {
    const attempt = pairingAttemptRef.current + 1;
    pairingAttemptRef.current = attempt;
    try {
      setRommPairing(null);
      setRommStatus({ type: "info", message: "Starting secure RomM pairing..." });
      const normalizedUrl = normalizeUrl(rommUrl);
      setRommUrl(normalizedUrl);
      const pairing = await invoke("begin_romm_device_auth", { serverUrl: normalizedUrl });
      if (pairingAttemptRef.current !== attempt) return;
      setRommPairing(pairing);
      setRommStatus({
        type: "info",
        message: `Approve Wingosy in RomM. Pairing code: ${pairing.user_code}`,
      });

      await shellOpen(pairing.verification_path_complete || pairing.verification_path);
      const deadline = Date.now() + Number(pairing.expires_in || 600) * 1000;
      let intervalMs = Math.max(2, Number(pairing.interval || 5)) * 1000;

      while (pairingAttemptRef.current === attempt && Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, intervalMs));
        if (pairingAttemptRef.current !== attempt) return;
        const result = await invoke("poll_romm_device_auth", {
          serverUrl: normalizedUrl,
          deviceCode: pairing.device_code,
        });
        if (result.status === "authorization_pending") continue;
        if (result.status === "slow_down") {
          intervalMs += 5000;
          continue;
        }
        if (result.status === "approved" && result.access_token) {
          onRommConnect(normalizedUrl, result.access_token);
          setRommSessionSaved(true);
          setRommConnectionStatus("online");
          setRommPairing(null);
          setRommStatus({
            type: "success",
            message: "Wingosy is paired with RomM. Click 'Sync Library' to pull your games.",
          });
          return;
        }
        if (result.status === "access_denied") throw new Error("RomM pairing was denied.");
        if (result.status === "expired_token") throw new Error("RomM pairing expired. Try again.");
        throw new Error(`RomM pairing failed: ${result.status}`);
      }
      if (pairingAttemptRef.current === attempt) {
        throw new Error("RomM pairing expired. Try again.");
      }
    } catch (err) {
      if (pairingAttemptRef.current !== attempt) return;
      setRommPairing(null);
      setRommStatus({ type: "error", message: err.message || String(err) });
    }
  }

  function cancelDevicePairing() {
    pairingAttemptRef.current += 1;
    setRommPairing(null);
    setRommStatus(null);
  }

  async function handleSyncRomM() {
    if (!rommUrl) {
      setRommStatus({ type: "error", message: "Enter a server URL first." });
      return;
    }
    try {
      setRommStatus({ type: "info", message: "Syncing library..." });
      const normalizedUrl = normalizeUrl(rommUrl);
      if (!rommToken) {
        setRommStatus({
          type: "error",
          message: "Pair Wingosy with RomM or connect with a client access token first.",
        });
        return;
      }
      const games = await invoke("sync_romm_library", {
        serverUrl: normalizedUrl, token: rommToken,
      });
      setRommStatus({ type: "success", message: `Synced ${games.length} games from RomM!` });
      // Refresh sidebar platform counts
      if (onLibraryChange) {
        onLibraryChange();
      }
    } catch (err) {
      setRommStatus({ type: "error", message: err.message || String(err) });
    }
  }

  async function loadRetroarchCloudSync() {
    try {
      const status = await invoke("get_retroarch_cloud_sync_status");
      setRetroarchCloudSync(status);
      if (status.username) setRetroarchCloudUsername(status.username);
    } catch (err) {
      setRetroarchCloudMessage({ type: "error", message: err?.message || String(err) });
    }
  }

  async function handleConfigureRetroarchCloudSync(event) {
    event.preventDefault();
    setRetroarchCloudBusy(true);
    setRetroarchCloudMessage(null);
    try {
      const status = await invoke("configure_retroarch_cloud_sync", {
        username: retroarchCloudUsername.trim(),
        password: retroarchCloudPassword,
      });
      setRetroarchCloudSync(status);
      setRetroarchCloudPassword("");
      setRetroarchCloudMessage({
        type: "success",
        message: "RetroArch now syncs saves and states directly with RomM. Wingosy will skip its RetroArch pre/post-launch sync.",
      });
    } catch (err) {
      setRetroarchCloudMessage({ type: "error", message: err?.message || String(err) });
    } finally {
      setRetroarchCloudBusy(false);
    }
  }

  async function handleDisableRetroarchCloudSync() {
    setRetroarchCloudBusy(true);
    setRetroarchCloudMessage(null);
    try {
      const status = await invoke("disable_retroarch_cloud_sync");
      setRetroarchCloudSync(status);
      setRetroarchCloudPassword("");
      setRetroarchCloudMessage({
        type: "success",
        message: "RomM Cloud Sync was disabled in RetroArch and its saved WebDAV credentials were cleared.",
      });
    } catch (err) {
      setRetroarchCloudMessage({ type: "error", message: err?.message || String(err) });
    } finally {
      setRetroarchCloudBusy(false);
    }
  }

  async function handleScanDirectory() {
    try {
      // If ROM directory is set, scan that. Otherwise, ask user to pick a folder.
      let pathToScan = romsDirectory;
      if (!pathToScan) {
        const selected = await open({ directory: true, multiple: false });
        if (!selected) return;
        pathToScan = selected;
      }
      
      setScanMessage({ type: "info", message: `Scanning ${pathToScan}...` });
      const games = await invoke("scan_directory", { path: pathToScan, recursive: true });
      setScanMessage({ type: "success", message: `Found ${games.length} games!` });
      if (onLibraryChange) onLibraryChange();
    } catch (err) {
      setScanMessage({ type: "error", message: err.message || String(err) });
    }
  }

  async function handleScanCustomDirectory() {
    try {
      const selected = await open({ directory: true, multiple: false });
      if (selected) {
        setScanMessage({ type: "info", message: `Scanning ${selected}...` });
        const games = await invoke("scan_directory", { path: selected, recursive: true });
        setScanMessage({ type: "success", message: `Found ${games.length} games!` });
        if (onLibraryChange) onLibraryChange();
      }
    } catch (err) {
      setScanMessage({ type: "error", message: err.message || String(err) });
    }
  }

  async function handleChangeRomsDirectory() {
    try {
      const selected = await open({ directory: true, multiple: false });
      if (!selected || selected === romsDirectory) return;

      const overview = await invoke("get_storage_overview");
      setStorageOverview(overview);
      setPendingRomsDirectory(selected);
      if ((overview.migratable_rom_count || 0) > 0) {
        setStorageMigrationDialogOpen(true);
        return;
      }
      await applyRomsDirectoryChange(selected, false);
    } catch (err) {
      setScanMessage({ type: "error", message: err.message || String(err) });
    }
  }

  async function applyRomsDirectoryChange(directory, migrateExisting) {
    setStorageChangeBusy(true);
    try {
      const result = await invoke("change_roms_directory", {
        newDirectory: directory,
        migrateExisting,
      });
      const cfg = await invoke("get_config");
      setConfig(cfg);
      setRomsDirectory(result.new_directory);
      setStorageMigrationDialogOpen(false);
      setPendingRomsDirectory("");
      await loadStorageOverview();
      onLibraryChange?.();

      if (!migrateExisting) {
        setScanMessage({
          type: "success",
          message: "New downloads will use the new folder. Existing games remain at their current paths.",
        });
        return;
      }

      const warnings = result.missing + result.conflicts + result.failed + result.source_cleanup_failed;
      setScanMessage({
        type: warnings > 0 ? "warning" : "success",
        message: `Moved ${result.moved} game${result.moved === 1 ? "" : "s"}. ${
          warnings > 0
            ? `${result.missing} missing, ${result.conflicts} conflicts, ${result.failed} failed, and ${result.source_cleanup_failed} old copies could not be removed. Existing destination files were not overwritten.`
            : "The new folder is now used for downloads."
        }`,
      });
    } catch (err) {
      setScanMessage({ type: "error", message: err.message || String(err) });
    } finally {
      setStorageChangeBusy(false);
    }
  }

  async function handleDownloadEmulator(emuId) {
    if (emuDownloadInflightRef.current.has(emuId)) return;
    emuDownloadInflightRef.current.add(emuId);
    setEmuInstallProgress((prev) => ({
      ...prev,
      [emuId]: {
        phase: "pending",
        downloaded: 0,
        total: null,
        percent: null,
      },
    }));
    setEmuMessage(null);
    try {
      const path = await invoke("download_emulator", { emulatorId: emuId });
      setEmuMessage({ type: "success", message: `Installed ${emuId} at ${path}` });
      await loadEmulators();
      await loadMissingCores();
    } catch (err) {
      setEmuInstallProgress((prev) => {
        const next = { ...prev };
        delete next[emuId];
        return next;
      });
      setEmuMessage({ type: "error", message: err.message || String(err) });
    } finally {
      emuDownloadInflightRef.current.delete(emuId);
    }
  }

  async function handleDownloadCore(coreFilename) {
    try {
      setDownloadingCore(coreFilename);
      setEmuMessage({ type: "info", message: `Downloading core ${coreFilename}...` });
      await invoke("download_retroarch_core", { coreName: coreFilename });
      setEmuMessage({ type: "success", message: `Installed core ${coreFilename}` });
      await loadEmulators();
      await loadMissingCores();
    } catch (err) {
      setEmuMessage({ type: "error", message: err.message || String(err) });
    } finally {
      setDownloadingCore(null);
    }
  }

  async function handleCheckCoreUpdates({ announce = true } = {}) {
    try {
      setCoreUpdateCheckBusy(true);
      const updates = await invoke("check_retroarch_core_updates");
      const normalized = Array.isArray(updates) ? updates : [];
      setRetroarchCoreUpdates(normalized);
      if (announce) {
        const available = normalized.filter((core) => core.update_available).length;
        const failed = normalized.filter((core) => core.check_error).length;
        if (available > 0) {
          setEmuMessage({ type: "info", message: `${available} RetroArch core update${available === 1 ? " is" : "s are"} available.` });
        } else if (failed > 0) {
          setEmuMessage({ type: "warning", message: `Could not check ${failed} installed core${failed === 1 ? "" : "s"}.` });
        } else {
          setEmuMessage({ type: "success", message: "Installed RetroArch cores are current." });
        }
      }
    } catch (err) {
      setEmuMessage({ type: "error", message: err.message || String(err) });
    } finally {
      setCoreUpdateCheckBusy(false);
    }
  }

  async function handleUpdateCore(coreFilename) {
    try {
      setDownloadingCore(coreFilename);
      setEmuMessage({ type: "info", message: `Updating core ${coreFilename}...` });
      await invoke("update_retroarch_core", { coreName: coreFilename });
      setEmuMessage({ type: "success", message: `Updated core ${coreFilename}. The previous DLL remains beside it as a backup.` });
      await loadEmulators();
      await handleCheckCoreUpdates({ announce: false });
    } catch (err) {
      setEmuMessage({ type: "error", message: err.message || String(err) });
    } finally {
      setDownloadingCore(null);
    }
  }

  function handleEmuMenuOpen(event, emu) {
    setEmuMenuAnchor(event.currentTarget);
    setSelectedEmu(emu);
  }

  function handleEmuMenuClose() {
    setEmuMenuAnchor(null);
    setSelectedEmu(null);
  }

  async function handleLaunchEmulator() {
    if (!selectedEmu?.installed_path) return;
    try {
      await invoke("launch_emulator", { emulatorPath: selectedEmu.installed_path });
      setEmuMessage({ type: "success", message: `Launched ${selectedEmu.name}` });
    } catch (err) {
      setEmuMessage({ type: "error", message: `Failed to launch: ${err}` });
    }
    handleEmuMenuClose();
  }

  async function handleOpenLocation() {
    if (!selectedEmu?.installed_path) return;
    try {
      await invoke("open_emulator_location", { emulatorPath: selectedEmu.installed_path });
    } catch (err) {
      setEmuMessage({ type: "error", message: `Failed to open location: ${err}` });
    }
    handleEmuMenuClose();
  }

  async function handleUninstallEmulator() {
    if (!selectedEmu?.id) return;
    
    // Only allow uninstalling managed emulators
    if (selectedEmu.install_type !== "managed") {
      setEmuMessage({ type: "error", message: "Can only uninstall emulators installed via Wingosy" });
      handleEmuMenuClose();
      return;
    }
    
    try {
      setEmuMessage({ type: "info", message: `Uninstalling ${selectedEmu.name}...` });
      await invoke("uninstall_emulator", { emulatorId: selectedEmu.id });
      setEmuMessage({ type: "success", message: `Successfully uninstalled ${selectedEmu.name}` });
      await loadEmulators();
      await loadMissingCores();
    } catch (err) {
      setEmuMessage({ type: "error", message: `Failed to uninstall: ${err}` });
    } finally {
      handleEmuMenuClose();
    }
  }

  // Hidden Games functions
  async function loadHiddenGames() {
    try {
      setHiddenLoading(true);
      const games = await invoke("get_hidden_games");
      setHiddenGames(games);
    } catch (err) {
      console.error("Failed to load hidden games:", err);
    } finally {
      setHiddenLoading(false);
    }
  }

  async function handleUnhideGame(gameId) {
    try {
      await invoke("unhide_game", { gameId });
      setHiddenGames(hiddenGames.filter(g => g.id !== gameId));
    } catch (err) {
      console.error("Failed to unhide game:", err);
    }
  }

  function handleOpenHiddenDialog() {
    loadHiddenGames();
    setHiddenDialogOpen(true);
  }

  function getInstallTypeLabel(installType) {
    switch (installType) {
      case "steam": return "Steam";
      case "system": return "System";
      case "portable": return "Portable";
      case "managed": return "Wingosy";
      case "custom": return "Custom";
      default: return "Installed";
    }
  }

  async function handleApplyPaths() {
    try {
      const count = await invoke("apply_detected_paths");
      setEmuMessage({ type: "success", message: `Applied ${count} emulator paths to config.` });
      await loadEmulators();
    } catch (err) {
      setEmuMessage({ type: "error", message: err.message || String(err) });
    }
  }

  const installedEmus = emulators.filter((e) => e.is_installed);
  const availableEmus = emulators.filter((e) => !e.is_installed && e.has_download);
  const unavailableEmus = emulators.filter((e) => !e.is_installed && !e.has_download);

  return (
    <Box
      sx={{
        p: { xs: 2, sm: 3 },
        maxWidth: 1120,
        width: "100%",
        mx: "auto",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        minHeight: 0,
        flex: 1,
      }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 2,
          flexWrap: "wrap",
          mb: 2,
        }}
      >
        <Button
          {...tauriNoDragProps()}
          data-argosy-sound="back"
          startIcon={<ArrowBackIcon />}
          onClick={onBack}
          color="inherit"
          sx={{ ...tauriNoDragSx, flexShrink: 0 }}
        >
          Back
        </Button>
        <Box
          {...tauriDragRegionProps()}
          sx={{
            flex: 1,
            minWidth: 120,
            minHeight: 40,
            display: "flex",
            alignItems: "center",
            ...tauriDragRegionSx,
          }}
        >
          <Typography variant="h4" sx={{ mb: 0 }}>
            Settings
          </Typography>
        </Box>
        <Tooltip
          title={{
            online: `Connected to RomM${rommUrl ? ` (${rommUrl})` : ""}`,
            offline: `RomM is offline or rejected the session${rommUrl ? ` (${rommUrl})` : ""}`,
            checking: "Checking RomM connection...",
            "not-configured": "RomM is not configured",
          }[rommConnectionStatus]}
        >
          <Box
            role="status"
            aria-label={`RomM connection: ${rommConnectionStatus}`}
            sx={{
              ...tauriNoDragSx,
              width: 36,
              height: 36,
              flexShrink: 0,
              display: "grid",
              placeItems: "center",
              borderRadius: "50%",
              bgcolor: "action.hover",
            }}
          >
            {rommConnectionStatus === "checking" ? (
              <CircularProgress size={20} thickness={5} />
            ) : (
              <CloudIcon
                fontSize="small"
                color={rommConnectionStatus === "online" ? "success" : "disabled"}
              />
            )}
          </Box>
        </Tooltip>
      </Box>

      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", md: "row" },
          gap: 2,
          flex: 1,
          minHeight: 0,
          mt: 1,
        }}
      >
        <Paper
          component="nav"
          variant="outlined"
          elevation={0}
          sx={{
            width: { xs: "100%", md: 232 },
            flexShrink: 0,
            borderRadius: 2,
            overflow: "hidden",
            alignSelf: { xs: "stretch", md: "flex-start" },
          }}
        >
          <List disablePadding sx={{ py: 0.5 }}>
            {SETTINGS_SECTIONS.map(({ id, label, Icon }) => (
              <ListItemButton
                key={id}
                selected={settingsSection === id}
                onClick={() => setSettingsSection(id)}
                data-testid={`settings-nav-${id}`}
                sx={{ py: 1.25, px: 2 }}
              >
                <ListItemIcon sx={{ minWidth: 40 }}>
                  <Icon fontSize="small" color={settingsSection === id ? "primary" : "action"} />
                </ListItemIcon>
                <ListItemText
                  primary={label}
                  primaryTypographyProps={{
                    variant: "body2",
                    fontWeight: settingsSection === id ? 600 : 400,
                  }}
                />
              </ListItemButton>
            ))}
          </List>
        </Paper>

        <Box
          sx={{
            flex: 1,
            minWidth: 0,
            minHeight: 0,
            overflowY: "auto",
            overflowX: "hidden",
            overscrollBehavior: "contain",
          }}
        >
      {settingsSection === "general" && (
      <Paper sx={SETTINGS_CARD_SX}>
        <Typography variant="h6" gutterBottom>UI</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Switch between desktop (default) and Immersive mode — a large-type, controller-friendly layout aligned with the Wingosy look. Optional OS fullscreen is ideal for couch play.
        </Typography>
        <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
          <Box data-testid="immersive-mode-row">
            <FormControlLabel
              control={
                <Switch
                  inputProps={/** @type {any} */ ({ "data-testid": "immersive-mode-switch" })}
                  checked={immersiveModeEnabled}
                  onChange={async (e) => {
                    const next = e.target.checked;
                    setImmersiveModeEnabled(next);
                    // When enabling Immersive mode, default fullscreen on.
                    const nextFs = next ? true : fullscreenEnabled;
                    if (next) setFullscreenEnabled(nextFs);
                    await persistDisplayFlags(next, nextFs);
                    if (onImmersiveModeChange) {
                      onImmersiveModeChange(next);
                    } else if (next && onLibraryChange) {
                      // Fallback: trigger library refresh so App.jsx picks up the new display flags
                      onLibraryChange();
                    }
                  }}
                />
              }
              label="Immersive mode"
            />
          </Box>
          <FormControlLabel
            control={
              <Switch
                inputProps={/** @type {any} */ ({ "data-testid": "immersive-fullscreen-switch" })}
                checked={fullscreenEnabled}
                disabled={!immersiveModeEnabled}
                onChange={async (e) => {
                  const nextFs = e.target.checked;
                  setFullscreenEnabled(nextFs);
                  await persistDisplayFlags(immersiveModeEnabled, nextFs);
                  if (onFullscreenChange) {
                    onFullscreenChange(nextFs);
                  }
                }}
              />
            }
            label="Fullscreen (Immersive)"
          />
          <Typography variant="caption" color="text.secondary">
            Tip: F11 toggles fullscreen. From the Immersive library, Esc exits to desktop.
          </Typography>
        </Box>
      </Paper>
      )}

      {settingsSection === "appearance" && (
      <Paper sx={SETTINGS_CARD_SX}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
          <PaletteIcon color="primary" />
          <Typography variant="h6">Appearance</Typography>
        </Box>
        
        {/* Theme Mode */}
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          Theme
        </Typography>
        <ToggleButtonGroup
          value={themeMode}
          exclusive
          onChange={async (e, newMode) => {
            if (!newMode) return;
            setThemeMode(newMode);
            try {
              const cfg = await invoke("get_config");
              cfg.display = cfg.display || {};
              cfg.display.theme = newMode;
              await invoke("save_config", { config: cfg });
            } catch (err) {
              console.error("Failed to save theme mode:", err);
            }
          }}
          size="small"
          sx={{ mb: 3 }}
        >
          <ToggleButton value="system" sx={{ px: 2 }}>System</ToggleButton>
          <ToggleButton value="light" sx={{ px: 2 }}>Light</ToggleButton>
          <ToggleButton value="dark" sx={{ px: 2 }}>Dark</ToggleButton>
        </ToggleButtonGroup>
        
        {/* Accent Color */}
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          Primary accent
        </Typography>
        <AccentHueSlider accentHue={accentHue} setAccentHue={setAccentHue} />

        <Typography variant="body2" color="text.secondary" sx={{ mb: 1, mt: 3 }}>
          Cloud and progress accent
        </Typography>
        <AccentHueSlider
          accentHue={secondaryAccentHue}
          setAccentHue={setSecondaryAccentHue}
          defaultHue={accentHue ?? 235}
          configKey="secondary_accent_hue"
          defaultLabel="Matches primary"
        />
        <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1 }}>
          Used for cloud-only games, downloads, and library sync progress. Reset it to follow the primary accent.
        </Typography>

        <Typography variant="body2" color="text.secondary" sx={{ mb: 1, mt: 3 }}>
          Library density
        </Typography>
        <ToggleButtonGroup
          value={libraryGridColumns}
          exclusive
          onChange={async (_, nextColumns) => {
            if (!nextColumns) return;
            setLibraryGridColumns(nextColumns);
            try {
              const cfg = await invoke("get_config");
              cfg.display = cfg.display || {};
              cfg.display.grid_columns = nextColumns;
              await invoke("save_config", { config: cfg });
            } catch (err) {
              console.error("Failed to save library density:", err);
            }
          }}
          size="small"
        >
          <ToggleButton value={6} sx={{ px: 2 }}>Compact</ToggleButton>
          <ToggleButton value={5} sx={{ px: 2 }}>Comfortable</ToggleButton>
          <ToggleButton value={4} sx={{ px: 2 }}>Spacious</ToggleButton>
        </ToggleButtonGroup>
        <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1 }}>
          Changes how many game cards fit in a row in desktop and Immersive mode. Applies when you return to the library.
        </Typography>

        <Typography variant="body2" color="text.secondary" sx={{ mb: 1, mt: 3 }}>
          Interface scale
        </Typography>
        <Slider
          size="small"
          aria-label="Interface scale"
          value={uiScale}
          min={75}
          max={150}
          step={5}
          marks={[
            { value: 75, label: "75%" },
            { value: 100, label: "100%" },
            { value: 150, label: "150%" },
          ]}
          valueLabelDisplay="auto"
          valueLabelFormat={(value) => `${value}%`}
          onChange={(_, value) => setUiScale(normalizeUiScale(value))}
          onChangeCommitted={(_, value) => persistUiScale(value)}
          sx={{ display: "block", maxWidth: 360, mx: 1 }}
        />
        <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1 }}>
          Scales the entire desktop and Immersive interface immediately.
        </Typography>

        <Typography variant="body2" color="text.secondary" sx={{ mb: 1, mt: 3 }}>
          Cover appearance
        </Typography>
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "minmax(0, 1fr) 180px" }, gap: 3 }}>
          <Box>
            <Typography variant="caption" color="text.secondary">Shape</Typography>
            <ToggleButtonGroup
              value={coverAppearance.aspectRatio}
              exclusive
              onChange={(_, value) => value && persistCoverAppearance({ aspectRatio: value })}
              size="small"
              sx={{ display: "flex", mt: 0.5, mb: 2 }}
            >
              <ToggleButton value="vertical">Vertical</ToggleButton>
              <ToggleButton value="square">Square</ToggleButton>
              <ToggleButton value="horizontal">Horizontal</ToggleButton>
            </ToggleButtonGroup>

            <Typography variant="caption" color="text.secondary">Corners</Typography>
            <ToggleButtonGroup
              value={coverAppearance.cornerRadius}
              exclusive
              onChange={(_, value) => value !== null && persistCoverAppearance({ cornerRadius: value })}
              size="small"
              sx={{ display: "flex", mt: 0.5, mb: 2 }}
            >
              <ToggleButton value={0}>Square</ToggleButton>
              <ToggleButton value={8}>Soft</ToggleButton>
              <ToggleButton value={16}>Rounded</ToggleButton>
            </ToggleButtonGroup>

            <Typography variant="caption" color="text.secondary">Frame</Typography>
            <ToggleButtonGroup
              value={coverAppearance.frameStyle}
              exclusive
              onChange={(_, value) => value && persistCoverAppearance({ frameStyle: value })}
              size="small"
              sx={{ display: "flex", mt: 0.5, mb: 2 }}
            >
              <ToggleButton value="minimal">Minimal</ToggleButton>
              <ToggleButton value="border">Border</ToggleButton>
              <ToggleButton value="glow">Glow</ToggleButton>
            </ToggleButtonGroup>

            <Typography variant="caption" color="text.secondary">Glow intensity</Typography>
            <ToggleButtonGroup
              value={coverAppearance.glowIntensity}
              exclusive
              disabled={coverAppearance.frameStyle !== "glow"}
              onChange={(_, value) => value && persistCoverAppearance({ glowIntensity: value })}
              size="small"
              sx={{ display: "flex", mt: 0.5, mb: 2 }}
            >
              <ToggleButton value="off">Off</ToggleButton>
              <ToggleButton value="low">Low</ToggleButton>
              <ToggleButton value="medium">Medium</ToggleButton>
              <ToggleButton value="high">High</ToggleButton>
            </ToggleButtonGroup>

            <Typography variant="caption" color="text.secondary">Platform label</Typography>
            <ToggleButtonGroup
              value={coverAppearance.badgePosition}
              exclusive
              onChange={(_, value) => value && persistCoverAppearance({ badgePosition: value })}
              size="small"
              sx={{ display: "flex", mt: 0.5, mb: 1 }}
            >
              <ToggleButton value="hidden">Off</ToggleButton>
              <ToggleButton value="top-left">Left</ToggleButton>
              <ToggleButton value="top-right">Right</ToggleButton>
            </ToggleButtonGroup>

            <Typography variant="caption" color="text.secondary">
              Label inset
            </Typography>
            <Slider
              size="small"
              value={coverAppearance.badgeInset}
              min={0}
              max={16}
              step={2}
              valueLabelDisplay="auto"
              disabled={coverAppearance.badgePosition === "hidden"}
              onChange={(_, value) => setCoverAppearance(normalizeCoverAppearance({ ...coverAppearance, badgeInset: value }))}
              onChangeCommitted={(_, value) => persistCoverAppearance({ badgeInset: value })}
              sx={{ display: "block", maxWidth: 280 }}
            />
          </Box>

          <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 1 }}>
            <Box
              aria-label="Cover appearance preview"
              sx={{
                position: "relative",
                width: 132,
                aspectRatio: coverAspectRatioCss(coverAppearance),
                overflow: "hidden",
                borderRadius: `${coverAppearance.cornerRadius}px`,
                border: coverAppearance.frameStyle === "border"
                  ? `2px solid ${colors.primary}80`
                  : "2px solid transparent",
                boxShadow: coverFrameShadow(coverAppearance, colors, false),
                background: `linear-gradient(145deg, ${colors.primaryDark}, ${colors.primaryLight})`,
              }}
            >
              <Box sx={{ position: "absolute", inset: 0, background: "linear-gradient(25deg, rgba(0,0,0,0.7), transparent 65%)" }} />
              {coverAppearance.badgePosition !== "hidden" ? (
                <Box
                  sx={{
                    position: "absolute",
                    ...platformBadgeSx(coverAppearance),
                    bgcolor: "rgba(0,0,0,0.75)",
                    color: "#fff",
                    px: 1,
                    py: 0.4,
                    fontSize: "0.6rem",
                    fontWeight: 700,
                    letterSpacing: "0.5px",
                  }}
                >
                  SNES
                </Box>
              ) : null}
              <Typography sx={{ position: "absolute", left: 12, right: 12, bottom: 12, color: "#fff", fontWeight: 700 }}>
                Preview
              </Typography>
            </Box>
            <Typography variant="caption" color="text.secondary">Desktop and Immersive</Typography>
          </Box>
        </Box>
      </Paper>
      )}

      {settingsSection === "sound" && (
      <Paper sx={SETTINGS_CARD_SX}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
          <VolumeUpIcon color="primary" />
          <Typography variant="h6">Sound (Immersive)</Typography>
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          UI feedback and background music apply only while Immersive mode is active (not on the desktop shell).
        </Typography>

        <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
          UI sounds
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1 }}>
          Argosy-style taps and navigation (bundled clips).
        </Typography>
        <FormControlLabel
          control={
            <Switch
              checked={uiSoundsEnabled}
              onChange={async (e) => {
                await persistUiSounds(e.target.checked);
              }}
            />
          }
          label="Enable UI sounds"
        />
        <Box sx={{ px: 1, mt: 1, mb: 2, maxWidth: 400 }}>
          <Typography variant="caption" color="text.secondary">
            Volume
          </Typography>
          <Slider
            size="small"
            disabled={!uiSoundsEnabled}
            value={uiSoundsVolume}
            min={0}
            max={100}
            valueLabelDisplay="auto"
            onChange={(_, v) => setUiSoundsVolume(v)}
            onChangeCommitted={(_, v) => persistUiSoundsVolume(v)}
          />
        </Box>

        <Typography variant="subtitle2" sx={{ mb: 0.5, mt: 1 }}>
          Background music
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1 }}>
          Optional looping track or shuffled folder playback while browsing in Immersive mode.
        </Typography>
        <FormControlLabel
          control={
            <Switch
              checked={ambientEnabled}
              onChange={async (e) => {
                await persistAmbient({ ambient_enabled: e.target.checked });
              }}
              disabled={!ambientPath}
            />
          }
          label="Play background music"
        />
        {!ambientPath ? (
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1, ml: 4.5 }}>
            Choose an audio file or folder below to enable.
          </Typography>
        ) : null}
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mb: 2 }}>
          <Button size="small" variant="outlined" onClick={pickAmbientFile}>
            Audio file…
          </Button>
          <Button size="small" variant="outlined" onClick={pickAmbientFolder}>
            Folder…
          </Button>
          {ambientPath ? (
            <Button size="small" color="inherit" onClick={clearAmbientSource}>
              Clear
            </Button>
          ) : null}
        </Box>
        {ambientPath ? (
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2, fontFamily: "monospace", fontSize: "0.75rem", wordBreak: "break-all" }}>
            {ambientIsFolder ? "[Folder] " : "[File] "}
            {ambientPath}
          </Typography>
        ) : null}
        {ambientIsFolder ? (
          <FormControlLabel
            sx={{ mb: 2 }}
            control={
              <Switch
                checked={ambientShuffle}
                onChange={async (e) => {
                  await persistAmbient({ ambient_shuffle: e.target.checked });
                }}
                disabled={!ambientPath}
              />
            }
            label="Shuffle tracks"
          />
        ) : null}
        <Box sx={{ px: 1, maxWidth: 400 }}>
          <Typography variant="caption" color="text.secondary">
            Music volume (ambient, up to {AMBIENT_VOLUME_MAX}%)
          </Typography>
          <Slider
            size="small"
            disabled={!ambientEnabled || !ambientPath}
            value={ambientVolume}
            min={0}
            max={AMBIENT_VOLUME_MAX}
            valueLabelDisplay="auto"
            onChange={(_, v) =>
              setAmbientVolume(Array.isArray(v) ? v[0] : v)
            }
            onChangeCommitted={(_, v) => {
              const value = Array.isArray(v) ? v[0] : v;
              persistAmbient({
                ambient_volume: normalizeAmbientVolume(value),
              });
            }}
          />
        </Box>
      </Paper>
      )}

      {settingsSection === "romm" && (
      <Paper sx={SETTINGS_CARD_SX}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
          <CloudIcon color="primary" />
          <Typography variant="h6">RomM Server</Typography>
          {rommSessionSaved && (
            <Chip
              size="small"
              color="success"
              icon={<CheckCircleIcon />}
              label="Session saved"
            />
          )}
        </Box>
        <TextField fullWidth label="Server URL" placeholder="romm.example.com or 192.168.1.2:3000"
          value={rommUrl} onChange={(e) => setRommUrl(e.target.value)} sx={{ mb: 2 }} size="small" />
        
        {/* Auth mode toggle */}
        <Box sx={{ mb: 2 }}>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            Authentication Method
          </Typography>
          <ToggleButtonGroup
            value={rommAuthMode}
            disabled={rommSessionSaved}
            exclusive
            onChange={(e, newMode) => {
              if (!newMode) return;
              cancelDevicePairing();
              setRommAuthMode(newMode);
            }}
            size="small"
            sx={{ mb: 2 }}
          >
            <ToggleButton value="pairing" sx={{ px: 2 }}>
              <OpenInNewIcon sx={{ mr: 1, fontSize: 18 }} />
              Device Pairing
            </ToggleButton>
            <ToggleButton value="token" sx={{ px: 2 }}>
              <VpnKeyIcon sx={{ mr: 1, fontSize: 18 }} />
              Access Token
            </ToggleButton>
          </ToggleButtonGroup>
        </Box>
        
        {rommAuthMode === "token" && (
          <Box sx={{ mb: 2 }}>
            <TextField
              fullWidth
              label="Device Name"
              value={rommDeviceName}
              onChange={(e) => setRommDeviceName(e.target.value)}
              size="small"
              sx={{ mb: 2 }}
              helperText={`Registered as wingosy-${(rommDeviceName.trim() || "windows-pc").toLowerCase().replace(/\s+/g, "-").replace(/^wingosy-/, "")}`}
            />
            <TextField 
              fullWidth 
              label="Access Token" 
              placeholder="Paste your RomM access token here"
              value={rommDirectToken} 
              onChange={(e) => setRommDirectToken(e.target.value)} 
              size="small"
              type="password"
            />
          </Box>
        )}
        
        <Box sx={{ display: "flex", gap: 2 }}>
          <Button
            variant="contained"
            onClick={handleConnectRomM}
            disabled={
              rommSessionSaved ||
              !rommUrl ||
              (rommAuthMode === "token"
                ? !rommDirectToken.trim()
                : Boolean(rommPairing))
            }
          >
            {rommPairing
              ? "Waiting for approval..."
              : rommSessionSaved
                ? "Connected"
                : rommAuthMode === "pairing"
                ? "Pair with RomM"
                : "Connect"}
          </Button>
          {rommPairing && (
            <Button variant="text" onClick={cancelDevicePairing}>Cancel</Button>
          )}
          <Button
            variant="outlined"
            onClick={onOpenSyncMonitor || handleSyncRomM}
            disabled={!rommUrl}
          >
            {onOpenSyncMonitor ? "Open Sync Monitor" : "Sync Library"}
          </Button>
          {rommSessionSaved && (
            <Button color="error" variant="text" onClick={handleDisconnectRomM}>
              Disconnect
            </Button>
          )}
        </Box>
        {rommStatus && <Alert severity={rommStatus.type} sx={{ mt: 2 }}>{rommStatus.message}</Alert>}

        <Box sx={{ mt: 3, pt: 3, borderTop: 1, borderColor: "divider" }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
            <CloudDownloadIcon color="primary" />
            <Typography variant="h6">RetroArch Cloud Sync</Typography>
            {retroarchCloudSync?.configured && (
              <Chip size="small" color="success" icon={<CheckCircleIcon />} label="Native sync active" />
            )}
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Use RomM 5.4+ as RetroArch&apos;s native WebDAV target for saves and states. While native
            save sync is active, Wingosy automatically skips its own RetroArch pre/post-launch sync;
            sync for other emulators is unchanged. RetroArch 1.22 or newer is required.
          </Typography>

          {retroarchCloudSync && (
            <Alert
              severity={retroarchCloudSync.configured ? "success" : retroarchCloudSync.native_save_sync_active ? "warning" : "info"}
              sx={{ mb: 2 }}
            >
              {retroarchCloudSync.message}
            </Alert>
          )}

          {retroarchCloudSync?.endpoint && (
            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 0.5, overflowWrap: "anywhere" }}>
              Endpoint: {retroarchCloudSync.endpoint}
            </Typography>
          )}
          {retroarchCloudSync?.config_path && (
            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 2, overflowWrap: "anywhere" }}>
              RetroArch config: {retroarchCloudSync.config_path}
            </Typography>
          )}

          <Box component="form" onSubmit={handleConfigureRetroarchCloudSync}>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2, mb: 1 }}>
              <TextField
                label="RomM username"
                value={retroarchCloudUsername}
                onChange={(event) => setRetroarchCloudUsername(event.target.value)}
                size="small"
                autoComplete="username"
                disabled={retroarchCloudBusy}
              />
              <TextField
                label={retroarchCloudSync?.configured ? "New RomM password" : "RomM password"}
                value={retroarchCloudPassword}
                onChange={(event) => setRetroarchCloudPassword(event.target.value)}
                size="small"
                type="password"
                autoComplete="current-password"
                disabled={retroarchCloudBusy}
              />
            </Box>
            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 2 }}>
              RetroArch requires HTTP Basic credentials and stores this password in retroarch.cfg.
              Close RetroArch before applying changes. Wingosy verifies the endpoint but does not
              retain a second copy of the password.
            </Typography>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
              <Button
                type="submit"
                variant="contained"
                disabled={
                  retroarchCloudBusy ||
                  !retroarchCloudSync?.available ||
                  !retroarchCloudUsername.trim() ||
                  !retroarchCloudPassword
                }
              >
                {retroarchCloudBusy
                  ? "Checking..."
                  : retroarchCloudSync?.configured
                    ? "Update credentials"
                    : "Enable native sync"}
              </Button>
              {retroarchCloudSync?.configured && (
                <Button
                  type="button"
                  color="error"
                  variant="outlined"
                  disabled={retroarchCloudBusy}
                  onClick={handleDisableRetroarchCloudSync}
                >
                  Disable native sync
                </Button>
              )}
              <Button
                type="button"
                variant="text"
                disabled={retroarchCloudBusy}
                onClick={loadRetroarchCloudSync}
              >
                Refresh status
              </Button>
            </Box>
          </Box>
          {retroarchCloudMessage && (
            <Alert severity={retroarchCloudMessage.type} sx={{ mt: 2 }}>
              {retroarchCloudMessage.message}
            </Alert>
          )}
        </Box>
      </Paper>
      )}

      {settingsSection === "library" && (
      <>
      <Paper sx={SETTINGS_CARD_SX}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
          <StorageIcon color="primary" />
          <Typography variant="h6">Storage</Typography>
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Review Wingosy file locations and choose where ROM downloads are stored.
        </Typography>

        {storageLoading && <LinearProgress sx={{ mb: 2, borderRadius: 1 }} />}
        {storageOverview && (
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))", lg: "repeat(4, minmax(0, 1fr))" },
              gap: 1.5,
              mb: 3,
            }}
          >
            <Paper variant="outlined" sx={{ p: 2, bgcolor: "action.hover" }}>
              <Typography variant="caption" color="text.secondary">Tracked ROMs</Typography>
              <Typography variant="h6">{storageOverview.tracked_rom_count}</Typography>
            </Paper>
            <Paper variant="outlined" sx={{ p: 2, bgcolor: "action.hover" }}>
              <Typography variant="caption" color="text.secondary">Tracked size</Typography>
              <Typography variant="h6">{formatStorageBytes(storageOverview.tracked_rom_bytes)}</Typography>
            </Paper>
            <Paper variant="outlined" sx={{ p: 2, bgcolor: "action.hover" }}>
              <Typography variant="caption" color="text.secondary">ROM drive free</Typography>
              <Typography variant="h6">
                {storageOverview.available_rom_bytes == null
                  ? "Unavailable"
                  : formatStorageBytes(storageOverview.available_rom_bytes)}
              </Typography>
            </Paper>
            <Paper variant="outlined" sx={{ p: 2, bgcolor: "action.hover" }}>
              <Typography variant="caption" color="text.secondary">Active downloads</Typography>
              <Typography variant="h6">{storageOverview.active_rom_downloads}</Typography>
            </Paper>
          </Box>
        )}

        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          ROM Storage Directory
        </Typography>
        <Box sx={{ 
          display: "flex", 
          alignItems: "center", 
          gap: 2, 
          mb: 2,
          p: 1.5,
          bgcolor: subtleSurfaceColor,
          borderRadius: 2,
        }}>
          <FolderOpenIcon color="action" />
          <Typography 
            variant="body2" 
            sx={{ 
              flex: 1, 
              fontFamily: "monospace",
              color: "text.primary",
              overflowWrap: "anywhere",
            }}
          >
            {romsDirectory || "Loading..."}
          </Typography>
          {storageOverview?.using_default_roms_directory && <Chip size="small" label="Default" />}
          <Button
            size="small"
            variant="outlined"
            onClick={handleChangeRomsDirectory}
            disabled={storageChangeBusy || activeRomDownloadCount > 0}
            title={activeRomDownloadCount > 0 ? "Wait for ROM downloads to finish before changing storage" : undefined}
          >
            Change
          </Button>
        </Box>

        <Alert severity="info" sx={{ mb: 2 }}>
          A folder change never silently moves files. Wingosy will offer to migrate tracked ROMs or use the new folder only for future downloads. Folder changes are blocked while a ROM is downloading.
        </Alert>

        {storageOverview?.locations?.length > 0 && (
          <List disablePadding sx={{ mb: 2 }}>
            {storageOverview.locations.map((location) => (
              <ListItem
                key={location.key}
                divider
                disableGutters
                secondaryAction={<Typography variant="caption">{formatStorageBytes(location.bytes)}</Typography>}
              >
                <ListItemIcon sx={{ minWidth: 40 }}><FolderOpenIcon fontSize="small" /></ListItemIcon>
                <ListItemText
                  primary={location.label}
                  secondary={location.path}
                  secondaryTypographyProps={{ sx: { fontFamily: "monospace", overflowWrap: "anywhere", pr: 8 } }}
                />
              </ListItem>
            ))}
          </List>
        )}

        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Scan for ROMs to add them to your library.
        </Typography>
        <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
          <Button 
            variant="contained" 
            onClick={handleScanDirectory}
            disabled={!romsDirectory}
            title={romsDirectory ? `Scan ${romsDirectory}` : "Set a ROM directory first"}
          >
            Scan ROM Directory
          </Button>
          <Button variant="outlined" onClick={handleScanCustomDirectory}>
            Scan Other Folder...
          </Button>
        </Box>
        {scanMessage && <Alert severity={scanMessage.type} sx={{ mt: 2 }}>{scanMessage.message}</Alert>}
        <RomDownloadValidation />
      </Paper>

      <Paper sx={SETTINGS_CARD_GRADIENT_SX}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
          <VisibilityOffIcon color="primary" />
          <Typography variant="h6">Hidden Games</Typography>
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          View and restore games that you've hidden from your library.
        </Typography>
        <Button
          variant="outlined"
          startIcon={<VisibilityIcon />}
          onClick={handleOpenHiddenDialog}
        >
          View Hidden Games
        </Button>
      </Paper>
      </>
      )}

      {settingsSection === "bios" && <BiosSettings />}

      {settingsSection === "emulators" && (
      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", lg: "row" },
          gap: 3,
          width: "100%",
          maxWidth: "100%",
          minWidth: 0,
          alignItems: "flex-start",
        }}
      >
      <Paper sx={{ ...SETTINGS_CARD_SX, flex: 1, minWidth: 0, maxWidth: "100%", overflow: "hidden" }}>
        <Box
          sx={{
            display: "flex",
            flexDirection: { xs: "column", sm: "row" },
            alignItems: { xs: "stretch", sm: "center" },
            justifyContent: "space-between",
            gap: 1.5,
            mb: 2,
            flexWrap: "wrap",
          }}
        >
          <Box
            sx={{
              display: "flex",
              flexDirection: { xs: "column", sm: "row" },
              alignItems: { xs: "flex-start", sm: "center" },
              gap: 1,
              flex: 1,
              minWidth: 0,
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap", minWidth: 0 }}>
            <SportsEsportsIcon color="primary" />
            <Typography variant="h6" sx={{ whiteSpace: "nowrap" }}>Emulators</Typography>
            <Chip label={`${installedEmus.length} installed`} size="small" color="success" variant="outlined" />
            {missingCores.length > 0 && (
              <Chip 
                label={`${missingCores.length} cores needed`} 
                size="small" 
                color="warning" 
                variant="outlined"
                icon={<MemoryIcon sx={{ fontSize: 14 }} />}
              />
            )}
            </Box>
          </Box>
          <Box sx={{ display: "flex", gap: 1, flexShrink: 0, alignItems: "center", alignSelf: { xs: "stretch", sm: "center" } }}>
            <Tooltip title="Auto-apply detected paths to config">
              <Button size="small" variant="outlined" onClick={handleApplyPaths} sx={{ whiteSpace: "nowrap" }}>
                Apply Paths
              </Button>
            </Tooltip>
            <Tooltip title="Re-scan for emulators">
              <IconButton size="small" onClick={() => { loadEmulators(); loadMissingCores(); }}><RefreshIcon /></IconButton>
            </Tooltip>
          </Box>
        </Box>

        {emuMessage && <Alert severity={emuMessage.type} onClose={() => setEmuMessage(null)} sx={{ mb: 2 }}>{emuMessage.message}</Alert>}
        {downloadingCore && <LinearProgress sx={{ mb: 2, borderRadius: 1 }} />}

        {installedEmus.length > 0 && (
          <>
            <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>Installed</Typography>
            <List dense>
              {installedEmus.map((emu) => {
                const isRetroArch = emu.id === "retroarch";
                const emuCores = isRetroArch ? missingCores : [];
                const availableCoreUpdates = isRetroArch
                  ? retroarchCoreUpdates.filter((core) => core.update_available)
                  : [];
                const isExpanded = expandedEmu === emu.id;
                
                return (
                  <Box key={emu.id}>
                    <ListItem 
                      sx={{ 
                        borderRadius: isExpanded ? "8px 8px 0 0" : 2, 
                        mb: isExpanded ? 0 : 0.5,
                        bgcolor: (theme) => semanticSurfaceColor(theme, "success", 0.08),
                        "&:hover": {
                          bgcolor: (theme) => semanticSurfaceColor(theme, "success", 0.12),
                        },
                        cursor: isRetroArch ? "pointer" : "default",
                        alignItems: "flex-start",
                        flexWrap: "wrap",
                        rowGap: 1,
                        columnGap: 0,
                        pr: 1,
                        pl: 1,
                      }}
                      onClick={() => isRetroArch && setExpandedEmu(isExpanded ? null : emu.id)}
                    >
                      <ListItemIcon sx={{ minWidth: 36, mt: 0.5 }}>
                        <CheckCircleIcon color="success" fontSize="small" />
                      </ListItemIcon>
                      <ListItemText
                        sx={{ 
                          flex: "1 1 200px", 
                          minWidth: 0, 
                          maxWidth: { xs: "100%", sm: "calc(100% - 48px)" },
                        }}
                        primary={
                          <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 0.75, columnGap: 1, rowGap: 0.5 }}>
                            <Typography component="span" variant="body2" fontWeight={600}>
                              {emu.name}
                            </Typography>
                            {emu.version && (
                              <Typography component="span" variant="caption" color="text.secondary">
                                v{emu.version}
                              </Typography>
                            )}
                            <Chip 
                              label={getInstallTypeLabel(emu.install_type)} 
                              size="small" 
                              color={emu.install_type === "steam" ? "primary" : "default"}
                              variant="outlined"
                              sx={{ fontSize: "0.65rem", height: 22 }}
                            />
                            {isRetroArch && emuCores.length > 0 && (
                              <Chip 
                                label={`${emuCores.length} cores needed`}
                                size="small" 
                                color="warning"
                                variant="filled"
                                sx={{ fontSize: "0.65rem", height: 22 }}
                              />
                            )}
                            {isRetroArch && availableCoreUpdates.length > 0 && (
                              <Chip
                                label={`${availableCoreUpdates.length} updates available`}
                                size="small"
                                color="info"
                                variant="filled"
                                sx={{ fontSize: "0.65rem", height: 22 }}
                              />
                            )}
                          </Box>
                        }
                        secondary={emu.installed_path}
                        secondaryTypographyProps={{
                          fontSize: "0.7rem",
                          sx: {
                            display: "block",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                            maxWidth: "100%",
                            mt: 0.5,
                          },
                        }}
                      />
                      <Box
                        sx={{
                          display: "flex",
                          flexDirection: { xs: "row", sm: "row" },
                          flexWrap: "wrap",
                          alignItems: "center",
                          justifyContent: "flex-end",
                          gap: 0.5,
                          flex: { xs: "1 1 100%", sm: "0 0 auto" },
                          flexBasis: { xs: "100%", sm: "auto" },
                          minWidth: 0,
                          pl: { xs: 4.5, sm: 0 },
                          order: { xs: 3, sm: 0 },
                        }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Tooltip title="Supported platforms / systems">
                          <Chip 
                            label={emu.supported_platforms.slice(0, 3).join(", ").toUpperCase() + (emu.supported_platforms.length > 3 ? "…" : "")} 
                            size="small" 
                            variant="outlined"
                            sx={{ 
                              fontSize: "0.65rem", 
                              maxWidth: { xs: 160, sm: 150 },
                              "& .MuiChip-label": { overflow: "hidden", textOverflow: "ellipsis", display: "block" },
                            }} 
                          />
                        </Tooltip>
                        <Box sx={{ display: "flex", alignItems: "center", flexShrink: 0, gap: 0.25, ml: { xs: "auto", sm: 0 } }}>
                        <Tooltip title="Launch">
                          <IconButton 
                            size="small" 
                            color="primary"
                            onClick={(e) => {
                              e.stopPropagation();
                              invoke("launch_emulator", { emulatorPath: emu.installed_path })
                                .then(() => setEmuMessage({ type: "success", message: `Launched ${emu.name}` }))
                                .catch(err => setEmuMessage({ type: "error", message: `Failed: ${err}` }));
                            }}
                          >
                            <PlayArrowIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Open folder">
                          <IconButton 
                            size="small"
                            onClick={(e) => {
                              e.stopPropagation();
                              invoke("open_emulator_location", { emulatorPath: emu.installed_path })
                                .catch(err => setEmuMessage({ type: "error", message: `Failed: ${err}` }));
                            }}
                          >
                            <FolderOpenIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <IconButton size="small" onClick={(e) => { e.stopPropagation(); handleEmuMenuOpen(e, emu); }}>
                          <MoreVertIcon fontSize="small" />
                        </IconButton>
                        {isRetroArch && (
                          <IconButton size="small" onClick={(e) => { e.stopPropagation(); setExpandedEmu(isExpanded ? null : emu.id); }}>
                            {isExpanded ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
                          </IconButton>
                        )}
                        </Box>
                      </Box>
                    </ListItem>
                    
                    {/* Cores section for RetroArch */}
                    {isRetroArch && (
                      <Collapse in={isExpanded}>
                        <Box sx={{ 
                          bgcolor: (theme) => semanticSurfaceColor(theme, "warning", 0.05),
                          borderRadius: "0 0 8px 8px",
                          border: "1px solid",
                          borderColor: (theme) => semanticSurfaceColor(theme, "warning", 0.2),
                          borderTop: "none",
                          mb: 0.5,
                          p: 2
                        }}>
                          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, flexWrap: "wrap", mb: emuCores.length > 0 || retroarchCoreUpdates.length > 0 ? 1.5 : 0 }}>
                            <Typography variant="subtitle2">Core management</Typography>
                            <Button
                              size="small"
                              variant="outlined"
                              startIcon={coreUpdateCheckBusy ? <CircularProgress size={14} /> : <RefreshIcon />}
                              onClick={() => handleCheckCoreUpdates()}
                              disabled={coreUpdateCheckBusy || downloadingCore !== null}
                            >
                              Check for updates
                            </Button>
                          </Box>
                          {availableCoreUpdates.length > 0 && (
                            <Box sx={{ mb: 2 }}>
                              <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1 }}>
                                Updates from the official Libretro buildbot:
                              </Typography>
                              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                                {availableCoreUpdates.map((core) => (
                                  <Button
                                    key={core.core_filename}
                                    size="small"
                                    variant="contained"
                                    startIcon={downloadingCore === core.core_filename ? <CircularProgress size={14} color="inherit" /> : <CloudDownloadIcon />}
                                    onClick={() => handleUpdateCore(core.core_filename)}
                                    disabled={downloadingCore !== null}
                                  >
                                    Update {formatLibretroDllLabel(core.core_filename)}
                                  </Button>
                                ))}
                              </Box>
                            </Box>
                          )}
                          {retroarchCoreUpdates.length > 0 && availableCoreUpdates.length === 0 && (
                            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: emuCores.length > 0 ? 2 : 0 }}>
                              No updates found for the installed known cores.
                            </Typography>
                          )}
                          {emuCores.length > 0 && (
                            <>
                              <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1 }}>
                                Missing cores for your game library:
                              </Typography>
                              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                                {emuCores.map((core) => (
                                  <Chip
                                    key={core.core_filename}
                                    data-testid="retroarch-core-chip"
                                    icon={downloadingCore === core.core_filename ? null : <MemoryIcon sx={{ fontSize: 14 }} />}
                                    label={`${formatLibretroDllLabel(core.core_filename)} (${core.platform_name})`}
                                    onClick={() => handleDownloadCore(core.core_filename)}
                                    onDelete={() => handleDownloadCore(core.core_filename)}
                                    deleteIcon={downloadingCore === core.core_filename ? <CircularProgress size={14} /> : <DownloadIcon sx={{ fontSize: 16 }} />}
                                    disabled={downloadingCore !== null}
                                    size="small"
                                  />
                                ))}
                              </Box>
                              {emuCores.length > 1 && (
                                <Button
                                  size="small"
                                  variant="outlined"
                                  color="warning"
                                  startIcon={<DownloadIcon />}
                                  onClick={async () => {
                                    for (const core of emuCores) await handleDownloadCore(core.core_filename);
                                  }}
                                  disabled={downloadingCore !== null}
                                  sx={{ mt: 1.5 }}
                                >
                                  Download All Cores
                                </Button>
                              )}
                            </>
                          )}
                        </Box>
                      </Collapse>
                    )}
                  </Box>
                );
              })}
            </List>
            <Menu
              anchorEl={emuMenuAnchor}
              open={Boolean(emuMenuAnchor)}
              onClose={handleEmuMenuClose}
            >
              <MenuItem onClick={handleLaunchEmulator}>
                <PlayArrowIcon fontSize="small" sx={{ mr: 1 }} />
                Launch Emulator
              </MenuItem>
              <MenuItem onClick={handleOpenLocation}>
                <FolderOpenIcon fontSize="small" sx={{ mr: 1 }} />
                Open Install Location
              </MenuItem>
              {selectedEmu?.install_type === "managed" && (
                <MenuItem 
                  onClick={handleUninstallEmulator}
                  sx={{ color: "error.main" }}
                >
                  <DeleteIcon fontSize="small" sx={{ mr: 1 }} />
                  Uninstall
                </MenuItem>
              )}
            </Menu>
          </>
        )}

        {availableEmus.length > 0 && (
          <>
            <Typography variant="subtitle2" color="text.secondary" sx={{ mt: 2, mb: 1 }}>
              Available for Download
            </Typography>
            <List dense>
              {availableEmus.map((emu) => {
                const prog = emuInstallProgress[emu.id];
                const busy = Boolean(prog);
                const btnLabel =
                  prog?.phase === "extract"
                    ? "Extracting…"
                    : prog?.phase === "pending"
                      ? "Starting…"
                      : prog
                        ? "Downloading…"
                        : "Install";
                const progressIndeterminate =
                  prog?.phase === "extract" ||
                  prog?.phase === "pending" ||
                  (prog?.phase === "download" && prog?.total == null);
                return (
                  <Box key={emu.id} sx={{ width: "100%", mb: 0.75 }}>
                    <ListItem
                      sx={{
                        borderRadius: 2,
                        flexDirection: "column",
                        alignItems: "stretch",
                        bgcolor: busy ? "action.hover" : "transparent",
                      }}
                    >
                      <Box sx={{ display: "flex", width: "100%", alignItems: "center", gap: 0.5 }}>
                        <ListItemIcon sx={{ minWidth: 36 }}>
                          <CloudDownloadIcon color="action" fontSize="small" />
                        </ListItemIcon>
                        <ListItemText
                          primary={emu.name}
                          secondary={emu.supported_platforms.join(", ").toUpperCase()}
                          secondaryTypographyProps={{ fontSize: "0.7rem" }}
                          sx={{ flex: 1, minWidth: 0 }}
                        />
                        <Button
                          size="small"
                          variant="contained"
                          startIcon={<DownloadIcon />}
                          onClick={() => handleDownloadEmulator(emu.id)}
                          disabled={busy}
                          sx={{ ml: 1, flexShrink: 0 }}
                        >
                          {btnLabel}
                        </Button>
                      </Box>
                      {prog ? (
                        <Box sx={{ width: "100%", pl: { xs: 0, sm: 4.5 }, pr: 0.5, mt: 1, boxSizing: "border-box" }}>
                          <LinearProgress
                            variant={progressIndeterminate ? "indeterminate" : "determinate"}
                            value={prog.percent ?? 0}
                            sx={{ borderRadius: 1, height: 6 }}
                          />
                          {prog.phase === "download" && (prog.downloaded > 0 || prog.total) ? (
                            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.75 }}>
                              {formatDownloadLabel({
                                downloaded: prog.downloaded,
                                total: prog.total,
                                percent: prog.percent,
                              })}
                            </Typography>
                          ) : null}
                          {prog.phase === "extract" ? (
                            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.75 }}>
                              Extracting archive…
                            </Typography>
                          ) : null}
                        </Box>
                      ) : null}
                    </ListItem>
                  </Box>
                );
              })}
            </List>
          </>
        )}

        {unavailableEmus.length > 0 && (
          <>
            <Typography variant="subtitle2" color="text.secondary" sx={{ mt: 2, mb: 1 }}>
              Manual Install Required
            </Typography>
            <List dense>
              {unavailableEmus.map((emu) => (
                <ListItem key={emu.id} sx={{ borderRadius: 2, mb: 0.5, opacity: 0.6 }}>
                  <ListItemIcon sx={{ minWidth: 36 }}>
                    <OpenInNewIcon color="action" fontSize="small" />
                  </ListItemIcon>
                  <ListItemText primary={emu.name} secondary="Download manually from the emulator's website" secondaryTypographyProps={{ fontSize: "0.7rem" }} />
                </ListItem>
              ))}
            </List>
          </>
        )}
        
        {/* Show missing cores alert if RetroArch is NOT installed but cores are needed */}
        {missingCores.length > 0 && !installedEmus.some(e => e.id === "retroarch") && (
          <Alert severity="warning" sx={{ mt: 2 }}>
            <Typography variant="body2" fontWeight={500}>
              {missingCores.length} cores needed for your games
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Install RetroArch to use these cores: {missingCores.map(c => c.platform_name).join(", ")}
            </Typography>
          </Alert>
        )}
      </Paper>

      {platforms.length > 0 && installedEmus.length > 0 ? (
        <Paper sx={{ ...SETTINGS_CARD_GRADIENT_SX, flex: 1, minWidth: 0, maxWidth: "100%", overflow: "hidden" }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2, flexWrap: "wrap" }}>
            <TuneIcon color="primary" />
            <Typography variant="h6" component="div" sx={{ flex: "1 1 auto", minWidth: 0 }}>
              Platform defaults
            </Typography>
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Choose which emulator to use for each platform. &quot;Auto&quot; uses the first available.
            RetroArch appears only after the mapped libretro core for that platform is installed.
          </Typography>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            {platforms.map(([platform, gameCount]) => {
              const compatibleEmus = installedEmus.filter((e) => {
                const platformMatch =
                  e.supported_platforms.includes(platform.id) ||
                  e.supported_platforms.includes("*");
                if (!platformMatch) return false;
                if (e.id === "retroarch") {
                  return retroarchCoreReadyPlatformIds.includes(platform.id);
                }
                return true;
              });
              if (compatibleEmus.length === 0) return null;

              const currentDefault = platformDefaults[platform.id] || "";
              const selectValue = compatibleEmus.some((e) => e.id === currentDefault) ? currentDefault : "";
              const raDll = retroarchCoreDllByPlatform[platform.id];
              const installedCoreChoices = installedRetroarchCoresByPlatform[platform.id] || [];
              const selectedCoreOverride = installedCoreChoices.includes(
                platformRetroarchCoreOverrides[platform.id],
              )
                ? platformRetroarchCoreOverrides[platform.id]
                : "";
              const effectiveRaCore = selectedCoreOverride || installedCoreChoices[0] || raDll;

              return (
                <Box key={platform.id} sx={{ display: "flex", alignItems: "center", gap: 2, flexWrap: "wrap" }}>
                  <Box sx={{ minWidth: 120 }}>
                    <Typography variant="body2" fontWeight={500}>
                      {platform.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {gameCount} game{gameCount !== 1 ? "s" : ""}
                    </Typography>
                  </Box>
                  <FormControl size="small" sx={{ minWidth: 160, flex: 1 }}>
                    <InputLabel>Emulator</InputLabel>
                    <Select
                      value={selectValue}
                      label="Emulator"
                      onChange={(e) => handleSetDefaultEmulator(platform.id, e.target.value)}
                    >
                      <MenuItem value="">
                        <em>Auto (use first available)</em>
                      </MenuItem>
                      {compatibleEmus.map((emu) => (
                        <MenuItem key={emu.id} value={emu.id}>
                          {emu.id === "retroarch" && effectiveRaCore
                            ? `${emu.name} (${formatLibretroDllLabel(effectiveRaCore)} core)`
                            : emu.name}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  {selectValue === "retroarch" && installedCoreChoices.length > 1 ? (
                    <FormControl size="small" sx={{ minWidth: 200, flex: 1 }}>
                      <InputLabel>RetroArch core</InputLabel>
                      <Select
                        value={selectedCoreOverride}
                        label="RetroArch core"
                        onChange={(event) => handleSetRetroarchCore(platform.id, event.target.value)}
                      >
                        <MenuItem value="">
                          <em>Auto ({formatLibretroDllLabel(installedCoreChoices[0])})</em>
                        </MenuItem>
                        {installedCoreChoices.map((core) => (
                          <MenuItem key={core} value={core}>
                            {formatLibretroDllLabel(core)}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  ) : null}
                </Box>
              );
            })}
          </Box>
        </Paper>
      ) : (
        <Paper sx={{ ...SETTINGS_CARD_GRADIENT_SX, flex: 1, minWidth: 0, maxWidth: "100%", overflow: "hidden" }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2, flexWrap: "wrap" }}>
            <TuneIcon color="primary" />
            <Typography variant="h6" component="div" sx={{ flex: "1 1 auto", minWidth: 0 }}>
              Platform defaults
            </Typography>
          </Box>
          <Typography variant="body2" color="text.secondary">
            Add games to your library and install at least one emulator to choose a default per platform.
          </Typography>
        </Paper>
      )}
      </Box>
      )}

      {settingsSection === "integrations" && (
      <Paper sx={SETTINGS_CARD_GRADIENT_SX}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
          <EmojiEventsIcon color="primary" />
          <Typography variant="h6">Integrations</Typography>
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          App-wide preferences for third-party services. These apply to your whole library, not individual games.
        </Typography>
        <FormControlLabel
          control={
            <Switch
              checked={retroachievementsEnabled}
              onChange={(e) => persistRetroachievements(e.target.checked)}
            />
          }
          label="Enable RetroAchievements"
        />
        <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1, maxWidth: 520 }}>
          Loads achievement definitions, earned progress, badge art, and hardcore unlocks from your connected RomM account.
          Configure your RetroAchievements account in RomM first, then sync games into Wingosy.
        </Typography>
        <Box sx={{ mt: 3, pt: 2, borderTop: 1, borderColor: "divider" }}>
          <Typography variant="subtitle1" sx={{ mb: 1 }}>RetroAchievements login for RetroArch</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2, maxWidth: 620 }}>
            Sign in once to enable achievements in your configured RetroArch installation and its supported libretro cores.
            Wingosy stores the login token in Windows Credential Manager; RetroArch also stores a token in its own configuration.
          </Typography>
          {raLogin?.username ? (
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
              <Typography variant="body2">Signed in as <strong>{raLogin.username}</strong></Typography>
              <Button variant="outlined" onClick={handleRetroAchievementsSync} disabled={raLoginBusy}>
                Sync to RetroArch
              </Button>
              <Button color="error" onClick={handleRetroAchievementsLogout} disabled={raLoginBusy}>
                Sign out
              </Button>
            </Box>
          ) : (
            <Box component="form" onSubmit={handleRetroAchievementsLogin} sx={{ display: "flex", gap: 1.5, flexWrap: "wrap", alignItems: "center" }}>
              <TextField label="RetroAchievements username" value={raUsername} onChange={(event) => setRaUsername(event.target.value)} size="small" autoComplete="username" />
              <TextField label="Password" type="password" value={raPassword} onChange={(event) => setRaPassword(event.target.value)} size="small" autoComplete="current-password" />
              <Button type="submit" variant="contained" disabled={raLoginBusy || !raUsername.trim() || !raPassword}>Sign in</Button>
            </Box>
          )}
          {raLogin?.username && !raLogin.retroarch_config && (
            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1 }}>
              No RetroArch config found yet. Start RetroArch once, then select Sync to RetroArch.
            </Typography>
          )}
          {raLoginMessage && <Alert severity={raLoginMessage.type} sx={{ mt: 2 }}>{raLoginMessage.message}</Alert>}
        </Box>
      </Paper>
      )}

      {settingsSection === "updates" && (
      <Paper sx={SETTINGS_CARD_SX}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
          <SystemUpdateIcon color="primary" />
          <Typography variant="h6">Updates</Typography>
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Wingosy checks GitHub for your selected channel. When a newer signed build is published, use{" "}
          <strong>Download &amp; install</strong> for an in-place update (Windows restarts the app when the installer
          finishes). You can still open the release page for installers or release notes.
        </Typography>
        <Box sx={{ display: "grid", gridTemplateColumns: "max-content max-content", columnGap: 2, rowGap: 0.5, mb: 2 }}>
          <Typography variant="body2" color="text.secondary">Wingosy</Typography>
          <Typography variant="body2" sx={{ fontFamily: "monospace", fontWeight: 600 }}>
            {appVersion || "—"}
          </Typography>
          <Typography variant="body2" color="text.secondary">RomM server</Typography>
          <Typography variant="body2" sx={{ fontFamily: "monospace", fontWeight: 600 }}>
            {rommServerVersion || "—"}
          </Typography>
        </Box>

        <FormControlLabel
          control={
            <Switch
              checked={autoUpdateEnabled}
              onChange={(e) => persistAutoUpdate(e.target.checked)}
            />
          }
          label="Automatic updates"
        />
        <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 2, ml: 4.5, maxWidth: 560 }}>
          When enabled, Wingosy installs available signed updates automatically after a startup check (no prompt).
          Manual checks below always use your selected channel.
        </Typography>

        <FormControl component="fieldset" sx={{ mb: 2 }} variant="standard">
          <FormLabel component="legend">Update channel</FormLabel>
          <RadioGroup
            value={updateChannel}
            onChange={(e) => requestChannelChange(e.target.value)}
          >
            <FormControlLabel value="stable" control={<Radio size="small" />} label="Stable — latest official release" />
            <FormControlLabel
              value="beta"
              control={<Radio size="small" />}
              label='Beta — prerelease builds (tag contains "beta")'
            />
            <FormControlLabel
              value="nightly"
              control={<Radio size="small" />}
              label='Nightly — automated prerelease builds (tag contains "nightly")'
            />
          </RadioGroup>
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5, maxWidth: 560 }}>
            Beta and Nightly apply to manual and startup checks. Signed in-app installs require a release that ships{" "}
            <code>latest.json</code> next to the installer.
          </Typography>
        </FormControl>

        <FormControlLabel
          control={
            <Switch
              checked={checkOnStartup}
              onChange={async (e) => {
                const next = e.target.checked;
                setCheckOnStartup(next);
                try {
                  const cfg = config || (await invoke("get_config"));
                  cfg.updater = cfg.updater || {};
                  cfg.updater.check_on_startup = next;
                  await invoke("save_config", { config: cfg });
                  setConfig(cfg);
                } catch {}
              }}
            />
          }
          label="Check for updates when Wingosy starts (uses your selected channel)"
        />

        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mt: 2 }}>
          <Button
            variant="contained"
            startIcon={<SystemUpdateIcon />}
            disabled={updateCheckLoading}
            onClick={handleCheckForUpdates}
            data-testid="check-for-updates-button"
          >
            {updateCheckLoading ? "Checking…" : "Check for updates"}
          </Button>
          <Button
            variant="outlined"
            startIcon={<OpenInNewIcon />}
            onClick={() => shellOpen("https://github.com/yash-1o1/wingosy-launcher/releases")}
          >
            All releases
          </Button>
        </Box>
        {updateMessage && (
          <Alert severity={updateMessage.type} onClose={() => setUpdateMessage(null)} sx={{ mt: 2 }}>
            {updateMessage.message}
          </Alert>
        )}
        {updateCheckLoading && <LinearProgress sx={{ mt: 2, borderRadius: 1 }} />}
        {updateCheckResult?.error && (
          <Alert severity="warning" sx={{ mt: 2 }}>
            {updateCheckResult.error}
            {updateCheckResult.channel ? (
              <Typography variant="caption" display="block" sx={{ mt: 1 }}>
                Channel: {updateCheckResult.channel}
              </Typography>
            ) : null}
          </Alert>
        )}
        {updateCheckResult && !updateCheckResult.error && updateCheckResult.is_update_available && (
          <Alert
            severity="success"
            sx={{ mt: 2 }}
            action={
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, alignItems: "center" }}>
                {updateCheckResult.signed_update_manifest_url ? (
                  <Button
                    color="inherit"
                    size="small"
                    disabled={signedUpdateInstalling}
                    onClick={() => handleInstallSignedUpdateFromSettings()}
                  >
                    {signedUpdateInstalling ? "Installing…" : "Download & install"}
                  </Button>
                ) : null}
                {updateCheckResult.release_url ? (
                  <Button color="inherit" size="small" onClick={() => shellOpen(updateCheckResult.release_url)}>
                    Open release
                  </Button>
                ) : null}
              </Box>
            }
          >
            Update available on {updateCheckResult.channel || updateChannel}
            {updateCheckResult.latest_version ? ` (${updateCheckResult.latest_version})` : ""}.
            {!updateCheckResult.signed_update_manifest_url ? (
              <Typography variant="caption" display="block" sx={{ mt: 1 }}>
                In-app install is unavailable for this release (missing or invalid signed updater manifest). Use{" "}
                <strong>Open release</strong> to download the installer manually.
              </Typography>
            ) : null}
          </Alert>
        )}
        {updateCheckResult && !updateCheckResult.error && !updateCheckResult.is_update_available && (
          <Alert severity="info" sx={{ mt: 2 }}>
            You’re up to date on {updateCheckResult.channel || updateChannel}
            {updateCheckResult.latest_version ? ` (latest: ${updateCheckResult.latest_version})` : ""}.
          </Alert>
        )}
      </Paper>
      )}

        </Box>
      </Box>

      <Dialog
        open={storageMigrationDialogOpen}
        onClose={() => !storageChangeBusy && setStorageMigrationDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <DriveFileMoveIcon />
            Move existing ROMs?
          </Box>
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" paragraph>
            Wingosy found <strong>{storageOverview?.migratable_rom_count || 0}</strong> tracked game
            {(storageOverview?.migratable_rom_count || 0) === 1 ? "" : "s"} ({formatStorageBytes(storageOverview?.migratable_rom_bytes)}) in the current ROM folder.
          </Typography>
          <Typography variant="body2" color="text.secondary" paragraph>
            <strong>Migrate ROMs</strong> copies each game into the new folder, updates its library path, and removes the old copy only after the database update succeeds. Existing destination files are never overwritten.
          </Typography>
          <Typography variant="body2" color="text.secondary" paragraph>
            <strong>Don&apos;t migrate</strong> leaves existing games where they are and sends future downloads to the new folder. Those existing games remain launchable from their saved paths.
          </Typography>
          <Box sx={{ p: 1.5, bgcolor: "action.hover", borderRadius: 2 }}>
            <Typography variant="caption" color="text.secondary">New ROM folder</Typography>
            <Typography variant="body2" sx={{ fontFamily: "monospace", overflowWrap: "anywhere" }}>
              {pendingRomsDirectory}
            </Typography>
          </Box>
          {storageChangeBusy && <LinearProgress sx={{ mt: 2, borderRadius: 1 }} />}
          {activeRomDownloadCount > 0 && (
            <Alert severity="warning" sx={{ mt: 2 }}>
              Wait for {activeRomDownloadCount} active ROM download{activeRomDownloadCount === 1 ? "" : "s"} to finish before changing storage.
            </Alert>
          )}
        </DialogContent>
        <DialogActions sx={{ flexWrap: "wrap" }}>
          <Button
            onClick={() => {
              setStorageMigrationDialogOpen(false);
              setPendingRomsDirectory("");
            }}
            disabled={storageChangeBusy}
          >
            Cancel
          </Button>
          <Button
            variant="outlined"
            onClick={() => applyRomsDirectoryChange(pendingRomsDirectory, false)}
            disabled={storageChangeBusy || activeRomDownloadCount > 0}
          >
            Don&apos;t migrate
          </Button>
          <Button
            variant="contained"
            startIcon={<DriveFileMoveIcon />}
            onClick={() => applyRomsDirectoryChange(pendingRomsDirectory, true)}
            disabled={storageChangeBusy || activeRomDownloadCount > 0}
          >
            Migrate ROMs
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={prereleaseLeaveDialogOpen} onClose={cancelPrereleaseLeave} maxWidth="sm" fullWidth>
        <DialogTitle>
          {leavingPrereleaseChannel === "beta" ? "Leave the Beta channel?" : "Leave the Nightly channel?"}
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" paragraph>
            You’re switching away from{" "}
            <strong>{leavingPrereleaseChannel === "beta" ? "Beta" : "Nightly"}</strong>. Your update checks will follow
            the{" "}
            <strong>
              {pendingChannel === "stable" ? "Stable" : pendingChannel === "beta" ? "Beta" : "Nightly"}
            </strong>{" "}
            channel.
          </Typography>
          <Typography variant="body2" color="text.secondary" paragraph>
            {pendingChannel === "stable" && (
              <>
                On <strong>Stable</strong>, in-app updates follow regular releases.{" "}
              </>
            )}
            If you want the <strong>latest stable build immediately</strong> (for example, to leave beta or nightly sooner
            than the next stable release), download and install it manually from{" "}
            <Box component="span" sx={{ fontWeight: 600 }}>GitHub Releases</Box> — the app does not downgrade by itself.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={cancelPrereleaseLeave}>Cancel</Button>
          <Button variant="contained" onClick={confirmPrereleaseLeave}>
            Continue
          </Button>
        </DialogActions>
      </Dialog>

      {/* Hidden Games Dialog */}
      <Dialog
        open={hiddenDialogOpen}
        onClose={() => setHiddenDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <VisibilityOffIcon />
            Hidden Games
          </Box>
        </DialogTitle>
        <DialogContent>
          {hiddenLoading ? (
            <LinearProgress sx={{ my: 2 }} />
          ) : hiddenGames.length === 0 ? (
            <Typography variant="body2" color="text.secondary" sx={{ py: 2, textAlign: "center" }}>
              No hidden games. Games you hide will appear here.
            </Typography>
          ) : (
            <List dense>
              {hiddenGames.map((game) => (
                <ListItem key={game.id}>
                  <ListItemText
                    primary={game.name}
                    secondary={game.platform_id?.toUpperCase()}
                    secondaryTypographyProps={{ fontSize: "0.7rem" }}
                  />
                  <Button
                    size="small"
                    variant="outlined"
                    startIcon={<VisibilityIcon />}
                    onClick={() => handleUnhideGame(game.id)}
                  >
                    Unhide
                  </Button>
                </ListItem>
              ))}
            </List>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setHiddenDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
