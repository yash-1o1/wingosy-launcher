import { useEffect, useMemo, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import CircularProgress from "@mui/material/CircularProgress";
import Alert from "@mui/material/Alert";
import { alpha } from "@mui/material/styles";
import ImmersiveGameTile from "./ImmersiveGameTile";
import LauncherIcon from "../components/LauncherIcon";
import { useAppTheme } from "../ThemeContext";
import { useRomDownloads } from "../RomDownloadsContext";
import CloudDownloadIcon from "@mui/icons-material/CloudDownload";
import CloudSyncIcon from "@mui/icons-material/CloudSync";
import Badge from "@mui/material/Badge";
import { scrollFocusedTileIntoView } from "./scrollFocusedTile";
import {
  hasLocalGameFile,
  isRemoteOnlyGame,
  LIBRARY_SORT_OPTIONS,
  librarySortTitle,
  prioritizeInstalledGames,
  selectRecentPlayableGames,
  sortVisibleGames,
} from "../utils/gameFilters";
import { isImmersiveHomeShortcut } from "../utils/keyboardShortcuts";
import { DEFAULT_LIBRARY_GRID_COLUMNS } from "../utils/libraryDensity";

const SECTIONS = [
  { id: "all", label: "All" },
  { id: "favorites", label: "Favorites" },
  { id: "recent", label: "Recent" },
  { id: "installed", label: "Installed" },
];
const PICKER_STYLE = {
  fontFamily: "inherit",
  fontSize: "1.125rem",
  fontWeight: 700,
  color: "text.primary",
  bgcolor: "background.paper",
  borderRadius: 1,
  px: 1,
  py: 0.5,
  "& option": { fontSize: "1rem", fontWeight: 400 },
};

function tileAt(grid, index) {
  return grid?.querySelector?.(`[data-immersive-index="${index}"]`) || null;
}

function focusTile(tile) {
  tile?.querySelector?.("button")?.focus?.({ preventScroll: true });
}

function titleInitial(title) {
  return librarySortTitle(title)?.normalize("NFD").toUpperCase().match(/^\p{L}/u)?.[0] ?? "#";
}

export default function ImmersiveLibrary({
  loading,
  error,
  games,
  platformDisplayNameById,
  selectedPlatformId = "",
  onSelectedPlatformChange,
  sortBy = "name",
  onSortChange,
  gridColumns = DEFAULT_LIBRARY_GRID_COLUMNS,
  selectedIndex,
  onSelectedIndexChange,
  onSelectGame,
  onExitImmersive,
  onOpenSettings,
  onOpenDownloads,
  onOpenSync,
  onToggleFavorite,
}) {
  const [section, setSection] = useState("all");
  const [keyboardNavigation, setKeyboardNavigation] = useState(false);
  const gridRef = useRef(null);
  const rootRef = useRef(null);
  const scrollRef = useRef(null);
  const platformPickerRef = useRef(null);
  const sortPickerRef = useRef(null);
  const lastVerticalMove = useRef(null);
  const { colors } = useAppTheme();
  const { getProgress, activeCount } = useRomDownloads();

  const favorites = useMemo(
    () => prioritizeInstalledGames(games.filter((g) => g.is_favorite)),
    [games]
  );

  const recent = useMemo(() => selectRecentPlayableGames(games), [games]);
  const platformOptions = useMemo(() => {
    const ids = new Set(games.map((game) => game.platform_id).filter(Boolean));
    return [...ids]
      .map((id) => ({ id, name: platformDisplayNameById?.get(id) || id }))
      .sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
  }, [games, platformDisplayNameById]);
  const availablePlatformId = platformOptions.some(({ id }) => id === selectedPlatformId) ? selectedPlatformId : "";
  const usesLibraryFilters = section === "all" || section === "installed";
  const activePlatformId = usesLibraryFilters ? availablePlatformId : "";
  const showPlatformPicker = !loading && usesLibraryFilters && platformOptions.length > 0;

  const visibleGames = useMemo(() => {
    if (section === "favorites") return favorites;
    if (section === "recent") return recent;
    const filtered = games.filter((game) =>
      (!activePlatformId || game.platform_id === activePlatformId) &&
      (section !== "installed" || (hasLocalGameFile(game) && !isRemoteOnlyGame(game)))
    );
    return sortVisibleGames(filtered, sortBy);
  }, [section, activePlatformId, games, sortBy, favorites, recent]);
  const showSortPicker = !loading && usesLibraryFilters && visibleGames.length > 0;

  const firstIndexByInitial = useMemo(() => {
    const index = new Map();
    if (usesLibraryFilters && sortBy === "name") {
      visibleGames.forEach((game, position) => {
        const initial = titleInitial(game.name);
        if (!index.has(initial)) index.set(initial, position);
      });
    }
    return index;
  }, [usesLibraryFilters, sortBy, visibleGames]);
  const initials = useMemo(() => [...firstIndexByInitial.keys()].sort((a, b) => a.localeCompare(b)), [firstIndexByInitial]);
  const currentInitial = titleInitial(visibleGames[selectedIndex]?.name);

  useEffect(() => {
    if (!loading && selectedPlatformId !== availablePlatformId) {
      onSelectedPlatformChange(availablePlatformId);
      if (usesLibraryFilters) onSelectedIndexChange(0);
    }
  }, [loading, selectedPlatformId, availablePlatformId, usesLibraryFilters, onSelectedPlatformChange, onSelectedIndexChange]);

  useEffect(() => {
    if (selectedIndex >= visibleGames.length) {
      onSelectedIndexChange(Math.max(0, visibleGames.length - 1));
    }
  }, [selectedIndex, visibleGames.length, onSelectedIndexChange]);

  useEffect(() => {
    // Ensure keyboard navigation works immediately in Immersive mode.
    // Some WebView/Tauri focus paths don't naturally focus this container.
    rootRef.current?.focus?.();
  }, [section]);

  useEffect(() => {
    if (loading) return;
    if (!visibleGames.length) return;
    // Keep the focused tile visible when navigating with keyboard/controller.
    const id = window.requestAnimationFrame(() => {
      if (document.activeElement === platformPickerRef.current || document.activeElement === sortPickerRef.current) return;
      const tile = tileAt(gridRef.current, selectedIndex);
      focusTile(tile);
      scrollFocusedTileIntoView(scrollRef.current, tile);
    });
    return () => window.cancelAnimationFrame(id);
  }, [loading, section, activePlatformId, sortBy, selectedIndex, visibleGames.length]);

  function selectPlatform(id) {
    onSelectedPlatformChange(id);
    onSelectedIndexChange(0);
  }

  function selectSort(value) {
    onSortChange(value);
    onSelectedIndexChange(0);
  }

  function selectSection(next) {
    if (next === section) return;
    setSection(next);
    onSelectedIndexChange(0);
  }

  function cycleSection(delta) {
    const current = SECTIONS.findIndex(({ id }) => id === section);
    const next = SECTIONS[(current + delta + SECTIONS.length) % SECTIONS.length];
    setKeyboardNavigation(true);
    selectSection(next.id);
  }

  function selectTile(index, column = null) {
    lastVerticalMove.current = column === null
      ? null
      : { column, index, games: visibleGames, gridColumns };
    onSelectedIndexChange(index);
    const tile = tileAt(gridRef.current, index);
    focusTile(tile);
    scrollFocusedTileIntoView(scrollRef.current, tile);
  }

  function handleKeyDown(e) {
    if (e.key === "Tab") {
      lastVerticalMove.current = null;
      setKeyboardNavigation(true);
    }
    if (e.target instanceof HTMLSelectElement) return;

    if (e.key === "F11") {
      // Let parent handler deal with it.
      return;
    }

    if (e.key === "Escape") {
      // Handled on `window` in `ImmersiveModeApp` (exit immersive / back).
      return;
    }

    if (e.key === "s" || e.key === "S") {
      e.preventDefault();
      onOpenSettings();
      return;
    }

    if (e.key === "f" || e.key === "F") {
      if (!loading && visibleGames.length && onToggleFavorite) {
        e.preventDefault();
        onToggleFavorite(visibleGames[selectedIndex].id);
      }
      return;
    }

    if (e.key === "PageUp") {
      e.preventDefault();
      cycleSection(-1);
      return;
    }

    if (e.key === "PageDown") {
      e.preventDefault();
      cycleSection(1);
      return;
    }

    if ((section !== "all" || activePlatformId) && isImmersiveHomeShortcut(e)) {
      e.preventDefault();
      setKeyboardNavigation(true);
      setSection("all");
      selectPlatform("");
      return;
    }

    if (loading) return;

    if (showSortPicker && (e.key === "x" || e.key === "X") && !e.ctrlKey && !e.altKey && !e.metaKey) {
      e.preventDefault();
      if (e.repeat) return;
      setKeyboardNavigation(true);
      const current = LIBRARY_SORT_OPTIONS.findIndex(({ id }) => id === sortBy);
      selectSort(LIBRARY_SORT_OPTIONS[(current + 1) % LIBRARY_SORT_OPTIONS.length].id);
      return;
    }

    if (showPlatformPicker && (e.key === "," || e.key === ".")) {
      e.preventDefault();
      setKeyboardNavigation(true);
      const ids = ["", ...platformOptions.map(({ id }) => id)];
      const current = ids.indexOf(activePlatformId);
      const direction = e.key === "," ? -1 : 1;
      selectPlatform(ids[(current + direction + ids.length) % ids.length]);
      return;
    }

    if (!visibleGames.length) return;

    if ((e.key === "[" || e.key === "]") && initials.length > 1) {
      e.preventDefault();
      setKeyboardNavigation(true);
      const direction = e.key === "[" ? -1 : 1;
      const current = Math.max(0, initials.indexOf(currentInitial));
      const target = initials[(current + direction + initials.length) % initials.length];
      selectTile(firstIndexByInitial.get(target));
      return;
    }

    let next = selectedIndex;
    let column = null;

    switch (e.key) {
      case "ArrowLeft":
        next = Math.max(0, selectedIndex - 1);
        break;
      case "ArrowRight":
        next = Math.min(visibleGames.length - 1, selectedIndex + 1);
        break;
      case "ArrowUp":
      case "ArrowDown": {
        const row = Math.floor(selectedIndex / gridColumns);
        const nextRowStart = (row + (e.key === "ArrowUp" ? -1 : 1)) * gridColumns;
        if (nextRowStart < 0 || nextRowStart >= visibleGames.length) break;

        const previous = lastVerticalMove.current;
        column = previous?.index === selectedIndex &&
          previous.games === visibleGames &&
          previous.gridColumns === gridColumns
          ? previous.column
          : selectedIndex % gridColumns;
        next = Math.min(visibleGames.length - 1, nextRowStart + column);
        break;
      }
      case "Enter":
        e.preventDefault();
        onSelectGame(visibleGames[selectedIndex]);
        return;
      default:
        return;
    }

    setKeyboardNavigation(true);
    if (next !== selectedIndex) {
      e.preventDefault();
      selectTile(next, column);
    }
  }

  return (
    <Box
      data-testid="immersive-library"
      tabIndex={0}
      ref={rootRef}
      onKeyDown={handleKeyDown}
      onPointerDown={(e) => {
        lastVerticalMove.current = null;
        setKeyboardNavigation(false);
        if (!(e.target instanceof HTMLSelectElement)) rootRef.current?.focus?.();
      }}
      sx={{
        flex: 1,
        minHeight: 0,
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        outline: "none",
        bgcolor: "background.default",
        backgroundImage: `radial-gradient(1200px 420px at 12% -8%, ${alpha(colors.primary, 0.14)} 0%, transparent 55%),
          radial-gradient(900px 380px at 88% 0%, ${alpha(colors.primaryLight, 0.08)} 0%, transparent 50%)`,
      }}
    >
      <Box
        sx={(t) => ({
          px: 5,
          pt: 3.5,
          pb: 2.5,
          background: `linear-gradient(180deg, ${alpha(t.palette.background.paper, 0.88)} 0%, ${alpha(t.palette.background.paper, 0.42)} 52%, transparent 100%)`,
          backdropFilter: "blur(14px)",
          WebkitBackdropFilter: "blur(14px)",
        })}
      >
        <Stack direction="row" alignItems="center" spacing={2} useFlexGap sx={{ flexWrap: "wrap" }}>
          <LauncherIcon size={48} />
          <Box sx={{ minWidth: 0 }}>
            <Typography
              variant="h4"
              sx={{
                fontWeight: 800,
                letterSpacing: "-0.6px",
                lineHeight: 1.15,
                background: `linear-gradient(135deg, ${colors.primary} 0%, ${colors.primaryLight} 100%)`,
                backgroundClip: "text",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              Wingosy
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, letterSpacing: "0.04em" }}>
              Immersive mode
            </Typography>
          </Box>
          <Box sx={{ flex: 1 }} />
          {SECTIONS.map(({ id, label }) => (
            <Button
              key={id}
              aria-pressed={section === id}
              variant={section === id ? "contained" : "outlined"}
              onClick={() => selectSection(id)}
              sx={{ borderRadius: 2, px: 2.25, textTransform: "none", fontWeight: 700 }}
            >
              {label}
            </Button>
          ))}
          <Divider flexItem orientation="vertical" sx={{ mx: 0.5 }} />
          {onOpenDownloads ? (
            <Badge
              color="primary"
              badgeContent={activeCount > 0 ? activeCount : 0}
              invisible={activeCount === 0}
              max={99}
            >
              <Button
                variant="outlined"
                startIcon={<CloudDownloadIcon />}
                onClick={onOpenDownloads}
                sx={{ borderRadius: 2, px: 2.25, textTransform: "none", fontWeight: 700 }}
              >
                Downloads
              </Button>
            </Badge>
          ) : null}
          {onOpenSync ? (
            <Button
              variant="outlined"
              startIcon={<CloudSyncIcon />}
              onClick={onOpenSync}
              sx={{ borderRadius: 2, px: 2.25, textTransform: "none", fontWeight: 700 }}
            >
              Sync
            </Button>
          ) : null}
          <Button variant="outlined" onClick={onOpenSettings} sx={{ borderRadius: 2, px: 2.25, textTransform: "none", fontWeight: 700 }}>
            Settings
          </Button>
          <Button
            data-testid="immersive-exit-to-desktop"
            color="error"
            variant="outlined"
            onClick={onExitImmersive}
            sx={{ borderRadius: 2, px: 2.25, textTransform: "none", fontWeight: 700 }}
          >
            Exit to desktop mode
          </Button>
        </Stack>
      </Box>

      {(showPlatformPicker || showSortPicker) && (
        <Stack direction="row" spacing={2} useFlexGap alignItems="center" sx={{ px: 5, pb: 1, flexWrap: "wrap" }}>
          {showPlatformPicker && (
            <Stack direction="row" spacing={2} useFlexGap alignItems="center" sx={{ flexWrap: "wrap" }}>
              <Typography component="label" variant="body2" htmlFor="immersive-library-platform">
                Platform
              </Typography>
              <Box
                ref={platformPickerRef}
                component="select"
                id="immersive-library-platform"
                value={activePlatformId}
                onChange={(e) => selectPlatform(e.currentTarget.value)}
                sx={PICKER_STYLE}
              >
                <option value="">All platforms</option>
                {platformOptions.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </Box>
              <Typography role="status" variant="body2" color="text.secondary">
                {visibleGames.length} {visibleGames.length === 1 ? "game" : "games"}
              </Typography>
              <Typography variant="caption" color="text.secondary">, / . or L3 / R3</Typography>
            </Stack>
          )}
          {showSortPicker && (
            <Stack direction="row" spacing={2} useFlexGap alignItems="center" sx={{ flexWrap: "wrap" }}>
              <Typography component="label" variant="body2" htmlFor="immersive-library-sort">
                Sort by
              </Typography>
              <Box
                ref={sortPickerRef}
                component="select"
                id="immersive-library-sort"
                value={sortBy}
                onChange={(e) => selectSort(e.currentTarget.value)}
                sx={PICKER_STYLE}
              >
                {LIBRARY_SORT_OPTIONS.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
              </Box>
              <Typography variant="caption" color="text.secondary">X to cycle</Typography>
            </Stack>
          )}
        </Stack>
      )}

      {!loading && initials.length > 1 && (
        <Stack direction="row" spacing={2} alignItems="center" sx={{ px: 5, pb: 1 }}>
          <Typography component="label" variant="body2" htmlFor="immersive-title-initial">
            Jump to initial
          </Typography>
          <Box
            component="select"
            id="immersive-title-initial"
            value={firstIndexByInitial.has(currentInitial) ? currentInitial : initials[0]}
            onChange={(e) => selectTile(firstIndexByInitial.get(e.currentTarget.value))}
            sx={PICKER_STYLE}
          >
            {initials.map((initial) => <option key={initial} value={initial}>{initial}</option>)}
          </Box>
          <Typography variant="caption" color="text.secondary">[ / ] or LT / RT</Typography>
        </Stack>
      )}

      <Box
        ref={scrollRef}
        sx={{
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
          overflowX: "hidden",
          overscrollBehavior: "contain",
          px: 5,
          py: 3,
        }}
      >
        {error ? (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        ) : null}

        {loading ? (
          <Box
            sx={{
              height: "60vh",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 2,
            }}
          >
            <CircularProgress color="primary" />
            <Typography variant="body2" color="text.secondary">
              Loading your library…
            </Typography>
          </Box>
        ) : visibleGames.length === 0 ? (
          <Box sx={{ height: "60vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Typography variant="h5" color="text.secondary">
              No games found.
            </Typography>
          </Box>
        ) : (
          <Box
            ref={gridRef}
            sx={{
              display: "grid",
              gridTemplateColumns: `repeat(${gridColumns}, minmax(0, 1fr))`,
              gap: 3,
              ...(keyboardNavigation && {
                '&:focus-within [data-immersive-cover="unselected"]': { filter: "saturate(0.4)" },
              }),
            }}
          >
            {visibleGames.map((g, idx) => (
              <Box key={g.id} data-immersive-index={idx}>
                <ImmersiveGameTile
                  game={g}
                  focused={idx === selectedIndex}
                  onFocus={() => onSelectedIndexChange(idx)}
                  onSelect={() => onSelectGame(g)}
                  downloadProgress={getProgress(g.id)}
                />
              </Box>
            ))}
          </Box>
        )}
      </Box>
    </Box>
  );
}
