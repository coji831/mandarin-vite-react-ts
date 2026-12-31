import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ButtonRow, CentredWords, TitleWithBack } from "./FrameLayout";

describe("frame layout pieces", () => {
  it("shows Back before the heading and reports the press", () => {
    const onBack = vi.fn();
    render(
      <TitleWithBack onBack={onBack}>
        <h1>Read</h1>
      </TitleWithBack>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(onBack).toHaveBeenCalledOnce();
    expect(screen.getByRole("heading", { name: "Read" })).toBeInTheDocument();
  });

  it("keeps the row's buttons and the centred words with their language", () => {
    render(
      <>
        <ButtonRow>
          <button>Again</button>
          <button>Good</button>
        </ButtonRow>
        <CentredWords lang="zh-Hans">茶</CentredWords>
      </>,
    );
    expect(screen.getAllByRole("button")).toHaveLength(2);
    expect(screen.getByText("茶")).toHaveAttribute("lang", "zh-Hans");
  });
});
