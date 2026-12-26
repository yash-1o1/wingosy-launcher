import { useEffect, useRef } from "react";

const STICK_ENGAGE_THRESHOLD = 0.55;
const STICK_RELEASE_THRESHOLD = 0.4;

function axisToDir(value, previousDirection) {
  const negativeThreshold = previousDirection === -1 ? STICK_RELEASE_THRESHOLD : STICK_ENGAGE_THRESHOLD;
  const positiveThreshold = previousDirection === 1 ? STICK_RELEASE_THRESHOLD : STICK_ENGAGE_THRESHOLD;
  if (value <= -negativeThreshold) return -1;
  if (value >= positiveThreshold) return 1;
  return 0;
}

/** Maps logical keys to `code` for closer-to-real keyboard events (WebView / MUI). */
const KEY_TO_CODE = {
  Escape: "Escape",
  Enter: "Enter",
  ArrowUp: "ArrowUp",
  ArrowDown: "ArrowDown",
  ArrowLeft: "ArrowLeft",
  ArrowRight: "ArrowRight",
  PageUp: "PageUp",
  PageDown: "PageDown",
  "[": "BracketLeft",
  "]": "BracketRight",
  ",": "Comma",
  ".": "Period",
  s: "KeyS",
  S: "KeyS",
  f: "KeyF",
  F: "KeyF",
  h: "KeyH",
  H: "KeyH",
  x: "KeyX",
};

function buildKeydown(key) {
  const code = KEY_TO_CODE[key] || "";
  return new KeyboardEvent("keydown", {
    key,
    ...(code ? { code } : {}),
    bubbles: true,
    cancelable: true,
  });
}

function dispatchLibraryKey(key) {
  const library = document.querySelector('[data-testid="immersive-library"]');
  if (library?.contains(document.activeElement)) library.dispatchEvent(buildKeydown(key));
}

function dispatchKey(key) {
  try {
    const evt = buildKeydown(key);
    const activeElement = document.activeElement;
    if (activeElement?.closest("[data-gamepad-dialog]")) {
      activeElement.dispatchEvent(evt);
      return;
    }
    // Shell routing (Escape, hints, launch) listens on `window` in `ImmersiveModeApp`.
    window.dispatchEvent(evt);
    // Library grid listens on its root `[data-testid="immersive-library"]`, not on `window`.
    const lib = document.querySelector('[data-testid="immersive-library"]');
    if (
      lib &&
      (key.startsWith("Arrow") ||
        key === "Enter" ||
        key === "PageUp" ||
        key === "PageDown" ||
        key === "s" ||
        key === "S")
    ) {
      lib.dispatchEvent(buildKeydown(key));
    }
  } catch {
    // ignore
  }
}

/**
 * Minimal "Big Picture" style controller mapping by translating gamepad input to existing keyboard handlers.
 *
 * Defaults (Xbox-style):
 * - D-pad / Left stick: Arrow keys
 * - A: Enter
 * - B: Escape
 * - LB/RB: PageUp/PageDown (section switching in library)
 * - LT/RT: brackets (title initial jumps in library)
 * - L3/R3: comma/period (platform cycling in library)
 * - Start: "s" (open settings in library)
 * - X: "x" (cycle sort options in library)
 * - Y: "f" (toggle favorite for the focused library game)
 * - Back/View: "h" (toggle on-screen help/hints)
 */
export function useGamepadKeyboardMapper({
  enabled = true,
  // used to prevent repeating navigation too fast
  repeatDelayMs = 240,
  repeatRateMs = 110,
} = {}) {
  const rafRef = useRef(0);
  const lastFireAt = useRef(new Map());
  const connectedOnce = useRef(false);
  const lastDigital = useRef({
    up: false,
    down: false,
    left: false,
    right: false,
    a: false,
    b: false,
    lb: false,
    rb: false,
    lt: false,
    rt: false,
    l3: false,
    r3: false,
    start: false,
    back: false,
    x: false,
    y: false,
  });

  useEffect(() => {
    if (!enabled) return undefined;
    let activePadIndex;
    let activePadId;
    let stickDirX = 0;
    let stickDirY = 0;

    function canFire(key, isHeld) {
      const now = Date.now();
      const last = lastFireAt.current.get(key) || 0;
      const min = isHeld ? repeatRateMs : repeatDelayMs;
      if (now - last < min) return false;
      lastFireAt.current.set(key, now);
      return true;
    }

    function tick() {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const gp = pads && pads.length ? pads.find(Boolean) : null;
      if (gp?.index !== activePadIndex || gp?.id !== activePadId) {
        activePadIndex = gp?.index;
        activePadId = gp?.id;
        stickDirX = 0;
        stickDirY = 0;
      }
      if (!gp) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }
      connectedOnce.current = true;

      const b = gp.buttons || [];
      const ax = gp.axes || [];

      // Standard mapping indices
      const pressedA = Boolean(b[0]?.pressed);
      const pressedB = Boolean(b[1]?.pressed);
      const pressedLB = Boolean(b[4]?.pressed);
      const pressedRB = Boolean(b[5]?.pressed);
      const pressedBack = Boolean(b[8]?.pressed);
      const pressedStart = Boolean(b[9]?.pressed);
      const pressedY = Boolean(b[3]?.pressed);
      const pressedUp = Boolean(b[12]?.pressed);
      const pressedDown = Boolean(b[13]?.pressed);
      const pressedLeft = Boolean(b[14]?.pressed);
      const pressedRight = Boolean(b[15]?.pressed);

      stickDirX = axisToDir(ax[0], stickDirX);
      stickDirY = axisToDir(ax[1], stickDirY);

      const digital = {
        up: pressedUp || stickDirY === -1,
        down: pressedDown || stickDirY === 1,
        left: pressedLeft || stickDirX === -1,
        right: pressedRight || stickDirX === 1,
        a: pressedA,
        b: pressedB,
        lb: pressedLB,
        rb: pressedRB,
        lt: gp.mapping === "standard" && Boolean(b[6]?.pressed),
        rt: gp.mapping === "standard" && Boolean(b[7]?.pressed),
        l3: gp.mapping === "standard" && Boolean(b[10]?.pressed),
        r3: gp.mapping === "standard" && Boolean(b[11]?.pressed),
        start: pressedStart,
        back: pressedBack,
        x: gp.mapping === "standard" && Boolean(b[2]?.pressed),
        y: pressedY,
      };

      const prev = lastDigital.current;

      // Edge-triggered buttons
      if (digital.a && !prev.a) dispatchKey("Enter");
      if (digital.b && !prev.b) dispatchKey("Escape");
      if (digital.lb && !prev.lb) dispatchKey("PageUp");
      if (digital.rb && !prev.rb) dispatchKey("PageDown");
      if (digital.lt && !prev.lt) dispatchLibraryKey("[");
      if (digital.rt && !prev.rt) dispatchLibraryKey("]");
      if (digital.l3 && !prev.l3) dispatchLibraryKey(",");
      if (digital.r3 && !prev.r3) dispatchLibraryKey(".");
      if (digital.start && !prev.start) dispatchKey("s");
      if (digital.x && !prev.x) dispatchLibraryKey("x");
      if (digital.y && !prev.y) dispatchKey("f");
      if (digital.back && !prev.back) dispatchKey("h");

      // Held navigation (dpad/stick)
      if (digital.up && canFire("ArrowUp", prev.up)) dispatchKey("ArrowUp");
      if (digital.down && canFire("ArrowDown", prev.down)) dispatchKey("ArrowDown");
      if (digital.left && canFire("ArrowLeft", prev.left)) dispatchKey("ArrowLeft");
      if (digital.right && canFire("ArrowRight", prev.right)) dispatchKey("ArrowRight");

      lastDigital.current = digital;
      rafRef.current = requestAnimationFrame(tick);
    }

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [enabled, repeatDelayMs, repeatRateMs]);

  useEffect(() => {
    if (!enabled) return undefined;

    function onConnect() {
      connectedOnce.current = true;
    }
    window.addEventListener("gamepadconnected", onConnect);
    return () => window.removeEventListener("gamepadconnected", onConnect);
  }, [enabled]);
}

