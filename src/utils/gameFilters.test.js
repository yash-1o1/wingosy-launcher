import { describe, expect, it } from "vitest";
import {
  filterVisibleGames,
  prioritizeInstalledGames,
  selectRecentPlayableGames,
  sortVisibleGames,
} from "./gameFilters";

const games = [
  { id: 1, name: "Super Mario Odyssey", platform_id: "switch", is_favorite: true, sync_state: "synced" },
  { id: 2, name: "Pokémon Scarlet", platform_id: "switch", sync_state: "RemoteOnly" },
  { id: 3, name: "Pokémon Pinball", platform_id: "gba" },
  { id: 4, name: "Pokémon White", platform_id: "nds" },
];

describe("filterVisibleGames", () => {
  it("shows only games from the selected platform", () => {
    expect(filterVisibleGames(games, "switch", "")).toEqual([games[0], games[1]]);
  });

  it("combines platform and case-insensitive search filters", () => {
    expect(filterVisibleGames(games, "switch", "POKÉMON")).toEqual([games[1]]);
  });

  it("normalizes accents and punctuation in search terms", () => {
    expect(filterVisibleGames(games, null, "pokemon-scarlet")).toEqual([games[1]]);
  });

  it("matches abbreviated and slightly misspelled title words", () => {
    expect(filterVisibleGames(games, null, "spr odyssy")).toEqual([games[0]]);
  });

  it("requires every fuzzy search word to match", () => {
    expect(filterVisibleGames(games, null, "pokemon odyssey")).toEqual([]);
  });

  it("returns every game when no filters are active", () => {
    expect(filterVisibleGames(games, null, "")).toEqual(games);
  });

  it("shows only favorited games when the favorites filter is active", () => {
    expect(filterVisibleGames(games, null, "", true)).toEqual([games[0]]);
  });

  it("filters installed and cloud-only games", () => {
    expect(filterVisibleGames(games, null, "", false, "installed")).toEqual([
      games[0],
      games[2],
      games[3],
    ]);
    expect(filterVisibleGames(games, null, "", false, "remote")).toEqual([games[1]]);
  });
});

describe("sortVisibleGames", () => {
  const sortableGames = [
    { id: 1, name: "Zelda", play_count: 2, last_played_at: "2026-01-01", release_year: 1986 },
    { id: 2, name: "Astro Bot", play_count: 8, last_played_at: "2026-08-01", release_year: 2024 },
    { id: 3, name: "Metroid", play_count: 4, last_played_at: null, release_year: null },
  ];

  it("sorts names alphabetically without mutating the source array", () => {
    const sorted = sortVisibleGames(sortableGames, "name");

    expect(sorted.map((game) => game.name)).toEqual(["Astro Bot", "Metroid", "Zelda"]);
    expect(sortableGames[0].name).toBe("Zelda");
  });

  it("sorts numeric stats from highest to lowest", () => {
    expect(sortVisibleGames(sortableGames, "play_count").map((game) => game.id)).toEqual([2, 3, 1]);
  });

  it("sorts past leading articles while preserving the original titles", () => {
    const titles = ["The Legend of Zelda", "A Short Hike", "An Odyssey", "The", "Theatre", "Adventure"];
    const gamesWithArticles = titles.map((name) => ({ name }));
    expect(sortVisibleGames(gamesWithArticles).map(({ name }) => name)).toEqual([
      "Adventure", "The Legend of Zelda", "An Odyssey", "A Short Hike", "The", "Theatre",
    ]);
    expect(sortVisibleGames(gamesWithArticles, "name", true).map(({ name }) => name)).toEqual([
      "Theatre", "The", "A Short Hike", "An Odyssey", "The Legend of Zelda", "Adventure",
    ]);
  });

  it("reverses the selected sort without moving missing values to the front", () => {
    expect(sortVisibleGames(sortableGames, "name", true).map((game) => game.name)).toEqual([
      "Zelda",
      "Metroid",
      "Astro Bot",
    ]);
    expect(sortVisibleGames(sortableGames, "release_year", false).map((game) => game.id)).toEqual([
      1,
      2,
      3,
    ]);
  });

  it("keeps missing values at the end of descending sorts", () => {
    expect(sortVisibleGames(sortableGames, "last_played").map((game) => game.id)).toEqual([2, 1, 3]);
    expect(sortVisibleGames(sortableGames, "release_year").map((game) => game.id)).toEqual([2, 1, 3]);
  });

  it.each(["user_rating", "personal_rating", "personal_difficulty"])("keeps unset %s at the end in either direction", (field) => {
    const games = [
      { id: 1, [field]: 0 },
      { id: 2, [field]: 4 },
      { id: 3, [field]: 2 },
      { id: 4, [field]: null },
    ];
    expect(sortVisibleGames(games, field).map(({ id }) => id)).toEqual([2, 3, 1, 4]);
    expect(sortVisibleGames(games, field, false).map(({ id }) => id)).toEqual([3, 2, 1, 4]);
  });

  it("orders additions by timestamp across different widths of fractional seconds", () => {
    const games = [
      { id: 1, created_at: "2026-01-01T01:00:00Z" },
      { id: 2, created_at: "2026-01-01T01:00:00.100Z" },
      { id: 3, created_at: null },
      { id: 4, created_at: "unknown" },
    ];
    expect(sortVisibleGames(games, "created_at").map(({ id }) => id)).toEqual([2, 1, 3, 4]);
  });
});

describe("selectRecentPlayableGames", () => {
  it("keeps only locally playable entries and sorts newest first", () => {
    const recentGames = [
      { id: 1, last_played_at: "2026-08-01", local_file_path: "C:\\ROMs\\one.gba" },
      { id: 2, last_played_at: "2026-09-01", local_file_path: null },
      { id: 3, last_played_at: null, local_file_path: "C:\\ROMs\\three.gba" },
      { id: 4, last_played_at: "2026-10-01", local_file_path: "C:\\ROMs\\four.gba" },
    ];

    expect(selectRecentPlayableGames(recentGames).map((game) => game.id)).toEqual([4, 1]);
  });

  it("honors the requested result limit", () => {
    const recentGames = [
      { id: 1, last_played_at: "2026-08-01", local_file_path: "one" },
      { id: 2, last_played_at: "2026-09-01", local_file_path: "two" },
    ];

    expect(selectRecentPlayableGames(recentGames, 1).map((game) => game.id)).toEqual([2]);
  });
});

describe("prioritizeInstalledGames", () => {
  it("places installed favorites first while preserving each group's sort order", () => {
    const favoriteGames = [
      { id: 1, name: "Alpha Cloud", local_file_path: null },
      { id: 2, name: "Bravo Installed", local_file_path: "C:\\ROMs\\bravo.gba" },
      { id: 3, name: "Charlie Cloud", local_file_path: "" },
      { id: 4, name: "Delta Installed", local_file_path: "C:\\ROMs\\delta.gba" },
    ];

    expect(prioritizeInstalledGames(favoriteGames).map((game) => game.id)).toEqual([2, 4, 1, 3]);
    expect(favoriteGames.map((game) => game.id)).toEqual([1, 2, 3, 4]);
  });
});
