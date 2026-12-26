import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { PageLinks } from "../PageLinks";

describe("PageLinks", () => {
  it("renders a named navigation with one link per item", () => {
    render(
      <MemoryRouter>
        <PageLinks
          label="More practice"
          links={[
            { label: "Writing practice", to: "/write" },
            { label: "Quiz", to: "/test/quiz" },
          ]}
        />
      </MemoryRouter>,
    );
    expect(screen.getByRole("navigation", { name: "More practice" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Writing practice" })).toHaveAttribute(
      "href",
      "/write",
    );
    expect(screen.getByRole("link", { name: "Quiz" })).toHaveAttribute("href", "/test/quiz");
  });
});
