import { useMemo, useState } from "react";
import { convertFileSrc } from "@tauri-apps/api/core";

function getCoverSrc(path) {
  if (!path) return null;
  const isLocal = /^[a-zA-Z]:/.test(path) || path.startsWith("\\") || path.startsWith("/");
  return isLocal ? convertFileSrc(path) : path;
}

export function useCoverImage(path) {
  const src = useMemo(() => getCoverSrc(path), [path]);
  const [attempt, setAttempt] = useState({ src, failed: false });
  if (attempt.src !== src) {
    setAttempt({ src, failed: false });
  }

  function handleError() {
    setAttempt((current) => current.src === src && !current.failed ? { src, failed: true } : current);
  }

  return {
    coverSrc: src,
    showCover: Boolean(src) && !(attempt.src === src && attempt.failed),
    onCoverError: handleError,
  };
}
