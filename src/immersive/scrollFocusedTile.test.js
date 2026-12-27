import { describe, expect, it } from "vitest";
import { scrollFocusedTileIntoView } from "./scrollFocusedTile";

function elementRect(top, bottom) {
  return { getBoundingClientRect: () => ({ top, bottom }) };
}

describe("scrollFocusedTileIntoView", () => {
  it("centers the focused tile when it passes the visible bottom", () => {
    const container = { ...elementRect(100, 700), scrollTop: 200 };

    expect(scrollFocusedTileIntoView(container, elementRect(620, 760), 24)).toBe(true);
    expect(container.scrollTop).toBe(490);
  });

  it("centers the focused tile when it passes the visible top", () => {
    const container = { ...elementRect(100, 700), scrollTop: 500 };

    expect(scrollFocusedTileIntoView(container, elementRect(80, 220), 24)).toBe(true);
    expect(container.scrollTop).toBe(250);
  });

  it("does not scroll a fully visible tile", () => {
    const container = { ...elementRect(100, 700), scrollTop: 200 };

    expect(scrollFocusedTileIntoView(container, elementRect(200, 500), 24)).toBe(false);
    expect(container.scrollTop).toBe(200);
  });

  it("aligns an oversized tile at the top and stays there on repeated checks", () => {
    const container = { ...elementRect(100, 380), scrollTop: 200 };

    expect(scrollFocusedTileIntoView(container, elementRect(240, 660), 24)).toBe(true);
    expect(container.scrollTop).toBe(316);
    expect(scrollFocusedTileIntoView(container, elementRect(124, 544), 24)).toBe(false);
    expect(container.scrollTop).toBe(316);
  });
});
