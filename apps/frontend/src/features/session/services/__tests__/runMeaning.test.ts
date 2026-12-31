// @vitest-environment node
import { describe, expect, it } from "vitest";
import { cleanMeaning } from "../runService";

describe("cleanMeaning", () => {
  it("drops the dictionary's classifier notes", () => {
    expect(cleanMeaning("person; people; CL:個|个[ge4],位[wei4]")).toBe("person; people");
    expect(cleanMeaning("to like")).toBe("to like");
  });
});
