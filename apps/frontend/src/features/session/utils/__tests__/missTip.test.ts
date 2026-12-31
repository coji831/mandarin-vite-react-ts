// @vitest-environment node
import { describe, expect, it } from "vitest";
import { missTip } from "../missTip";

describe("missTip", () => {
  it("keeps the wireframe's sentence for a third tone before a neutral one", () => {
    expect(missTip([3, 5])).toBe("Keep the first low and let the second fall short and light.");
  });

  it("speaks to one syllable without counting", () => {
    expect(missTip([1])).toBe("Hold it high and level.");
    expect(missTip([4])).toBe("Drop it sharply from high.");
  });

  it("follows the tones of each syllable", () => {
    expect(missTip([2, 4])).toBe(
      "Raise the first from the middle and drop the second sharply from high.",
    );
    expect(missTip([1, 1, 5])).toBe(
      "Hold the first high and level, hold the second high and level and let the third fall short and light.",
    );
  });

  it("names the change of a third tone before another third tone", () => {
    expect(missTip([3, 3])).toBe("Say the first as a 2nd tone and keep the second low.");
  });

  it("falls back when the word has no pinyin", () => {
    expect(missTip([])).toBe("Listen, then copy the tones.");
  });
});
