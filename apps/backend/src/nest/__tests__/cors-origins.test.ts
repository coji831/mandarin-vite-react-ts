/**
 * The CORS allowlist is exact: the product domains pass, shared hosting domains do not.
 */
import { describe, expect, it } from "vitest";
import { corsOptions } from "../cors-options.js";

function allows(origin: string | undefined): boolean {
  let allowed = false;
  const check = corsOptions.origin as (
    o: string | undefined,
    cb: (err: Error | null, allow?: boolean) => void,
  ) => void;
  check(origin, (_err, allow) => {
    allowed = allow === true;
  });
  return allowed;
}

describe("CORS origins", () => {
  it.each([
    "https://pinyin-pal.com",
    "https://www.pinyin-pal.com",
    "https://pinyin-pal.online",
    "https://www.pinyin-pal.online",
    "http://localhost:5173",
  ])("allows %s", (origin) => {
    expect(allows(origin)).toBe(true);
  });

  it.each([
    "https://anyone.vercel.app",
    "https://anyone.up.railway.app",
    "https://pinyin-pal.com.example.net",
    "http://pinyin-pal.com",
  ])("refuses %s", (origin) => {
    expect(allows(origin)).toBe(false);
  });

  it("allows requests without an origin", () => {
    expect(allows(undefined)).toBe(true);
  });
});
