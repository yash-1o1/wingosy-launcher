const titleCollator = new Intl.Collator(undefined, { sensitivity: "base" });

export const LIBRARY_SORT_OPTIONS = [
  { id: "name", label: "Name" },
  { id: "last_played", label: "Recently played" },
  { id: "play_count", label: "Most played" },
  { id: "play_time", label: "Playtime" },
  { id: "release_year", label: "Release year" },
  { id: "user_rating", label: "Community rating" },
  { id: "personal_rating", label: "Personal rating" },
  { id: "personal_difficulty", label: "Personal difficulty" },
  { id: "created_at", label: "Recently added" },
];

export function librarySortTitle(title) {
  return title?.trim().replace(/^(?:the|an|a)\s+(?=\S)/i, "");
}

export function filterVisibleGames(
  games,
  platformId,
  searchQuery,
  favoritesOnly = false,
  availability = "all"
) {
  const normalizedQuery = normalizeSearchText(searchQuery);

  return games.filter((game) => {
    if (platformId && game.platform_id !== platformId) {
      return false;
    }

    if (normalizedQuery && !matchesSearch(game.name, normalizedQuery)) {
      return false;
    }

    if (favoritesOnly && !game.is_favorite) {
      return false;
    }

    const remoteOnly = isRemoteOnlyGame(game);
    if (availability === "installed" && remoteOnly) {
      return false;
    }
    if (availability === "remote" && !remoteOnly) {
      return false;
    }

    return true;
  });
}

function matchesSearch(value, normalizedQuery) {
  const normalizedValue = normalizeSearchText(value);
  if (!normalizedValue) return false;
  if (normalizedValue.includes(normalizedQuery)) return true;

  const valueWords = normalizedValue.split(" ");
  return normalizedQuery
    .split(" ")
    .every((queryWord) => valueWords.some((valueWord) => wordsMatch(queryWord, valueWord)));
}

function wordsMatch(queryWord, valueWord) {
  if (valueWord.startsWith(queryWord)) return true;
  if (queryWord.length >= 3 && valueWord.includes(queryWord)) return true;
  if (queryWord.length >= 3 && isSubsequence(queryWord, valueWord)) return true;

  const allowedEdits = queryWord.length >= 7 ? 2 : queryWord.length >= 4 ? 1 : 0;
  return allowedEdits > 0 && editDistanceWithin(queryWord, valueWord, allowedEdits);
}

function normalizeSearchText(value) {
  return String(value ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function isSubsequence(query, value) {
  let queryIndex = 0;
  for (const character of value) {
    if (character === query[queryIndex]) queryIndex += 1;
    if (queryIndex === query.length) return true;
  }
  return false;
}

function editDistanceWithin(left, right, limit) {
  if (Math.abs(left.length - right.length) > limit) return false;

  let previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let leftIndex = 1; leftIndex <= left.length; leftIndex += 1) {
    const current = [leftIndex];
    let rowMinimum = current[0];

    for (let rightIndex = 1; rightIndex <= right.length; rightIndex += 1) {
      const substitutionCost = left[leftIndex - 1] === right[rightIndex - 1] ? 0 : 1;
      current[rightIndex] = Math.min(
        current[rightIndex - 1] + 1,
        previous[rightIndex] + 1,
        previous[rightIndex - 1] + substitutionCost
      );
      rowMinimum = Math.min(rowMinimum, current[rightIndex]);
    }

    if (rowMinimum > limit) return false;
    previous = current;
  }

  return previous[right.length] <= limit;
}

export function sortVisibleGames(
  games,
  sortBy = "name",
  descending = sortBy !== "name"
) {
  const sorted = [...games];

  sorted.sort((left, right) => {
    switch (sortBy) {
      case "last_played":
        return compareValues(left.last_played_at, right.last_played_at, descending);
      case "play_count":
        return compareValues(left.play_count, right.play_count, descending);
      case "play_time":
        return compareValues(left.play_time_minutes, right.play_time_minutes, descending);
      case "release_year":
        return compareValues(left.release_year, right.release_year, descending);
      case "user_rating":
      case "personal_rating":
      case "personal_difficulty":
        return compareValues(positiveRating(left[sortBy]), positiveRating(right[sortBy]), descending);
      case "created_at":
        return compareValues(parsedDate(left.created_at), parsedDate(right.created_at), descending);
      default:
        return compareValues(librarySortTitle(left.name), librarySortTitle(right.name), descending, titleCollator.compare)
          || compareValues(left.name, right.name, descending, titleCollator.compare);
    }
  });

  return sorted;
}

function positiveRating(value) {
  return Number.isFinite(value) && value > 0 ? value : null;
}

function parsedDate(value) {
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? timestamp : null;
}

export function isRemoteOnlyGame(game) {
  return String(game.sync_state).toLowerCase().replace(/[^a-z]/g, "") === "remoteonly";
}

export function hasLocalGameFile(game) {
  return typeof game.local_file_path === "string" && game.local_file_path.trim().length > 0;
}

export function prioritizeInstalledGames(games) {
  const installed = [];
  const cloudOnly = [];

  for (const game of games) {
    (hasLocalGameFile(game) ? installed : cloudOnly).push(game);
  }

  return [...installed, ...cloudOnly];
}

export function selectRecentPlayableGames(games, limit = 24) {
  return games
    .filter((game) => game.last_played_at && game.local_file_path)
    .sort((left, right) =>
      String(right.last_played_at).localeCompare(String(left.last_played_at))
    )
    .slice(0, limit);
}

function compareValues(left, right, descending, compare = defaultCompare) {
  if (left == null) return right == null ? 0 : 1;
  if (right == null) return -1;
  const result = compare(left, right);
  return descending ? -result : result;
}

/** @returns {number} */
function defaultCompare(left, right) {
  return left < right ? -1 : left > right ? 1 : 0;
}
