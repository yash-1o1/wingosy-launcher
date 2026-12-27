export function scrollFocusedTileIntoView(container, tile, padding = 24) {
  if (!container || !tile) return false;

  const containerRect = container.getBoundingClientRect();
  const tileRect = tile.getBoundingClientRect();
  const viewportHeight = containerRect.bottom - containerRect.top;
  if (viewportHeight <= 0) return false;

  const inset = viewportHeight > padding * 2 ? padding : 0;
  const visibleTop = containerRect.top + inset;
  const visibleBottom = containerRect.bottom - inset;
  if (tileRect.top >= visibleTop && tileRect.bottom <= visibleBottom) return false;

  const room = visibleBottom - visibleTop - (tileRect.bottom - tileRect.top);
  const targetTop = visibleTop + Math.max(0, room / 2);
  const offset = tileRect.top - targetTop;
  if (Math.abs(offset) < 1) return false;

  container.scrollTop += offset;
  return true;
}
