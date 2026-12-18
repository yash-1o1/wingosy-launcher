import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import ImmersiveClock from "./ImmersiveClock";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function timeLabel(time) {
  return time.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

it("uses local time and updates on the minute boundary", () => {
  vi.useFakeTimers();
  const before = new Date(2026, 11, 18, 9, 59, 59, 900);
  vi.setSystemTime(before);
  render(<ImmersiveClock />);
  const clock = screen.getByText(timeLabel(before), { selector: "time" });
  expect(clock).toHaveAttribute("datetime", before.toISOString());

  act(() => vi.advanceTimersByTime(99));
  expect(clock).toHaveTextContent(timeLabel(before));
  act(() => vi.advanceTimersByTime(1));
  const nextMinute = new Date(before.getTime() + 100);
  expect(clock).toHaveTextContent(timeLabel(nextMinute));
  expect(clock).toHaveAttribute("datetime", nextMinute.toISOString());
});

it("refreshes when the window regains focus and clears the timer on unmount", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 18, 9));
  const { unmount } = render(<ImmersiveClock />);
  const resumed = new Date(2026, 11, 18, 11, 30);
  vi.setSystemTime(resumed);
  fireEvent.focus(window);
  expect(screen.getByText(timeLabel(resumed), { selector: "time" })).toBeInTheDocument();
  expect(vi.getTimerCount()).toBe(1);

  unmount();
  fireEvent.focus(window);
  expect(vi.getTimerCount()).toBe(0);
});
