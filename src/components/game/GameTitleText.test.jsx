import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import GameTitleText from "./GameTitleText";

describe("GameTitleText", () => {
  it("emphasizes the subtitle while preserving the full heading name", () => {
    const title = "Series: Chapter: The Finale";
    render(<h1><GameTitleText title={title} /></h1>);

    const heading = screen.getByRole("heading", { name: title });
    expect(heading.querySelector("span")).toHaveTextContent("Series:");
    expect(heading).toHaveTextContent(title);
  });

  it.each(["Standalone Title", "Chapter:", "Chapter:Two", ": Chapter"])(
    "keeps %s on the unsplit rendering path",
    (title) => {
      render(<h1><GameTitleText title={title} /></h1>);

      const heading = screen.getByRole("heading", { name: title });
      expect(heading.childElementCount).toBe(0);
    },
  );
});
