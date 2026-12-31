import { afterAll, afterEach, vi } from "vitest";
import { Blob as NodeBlob, File as NodeFile } from "node:buffer";
import { blockNetwork } from "../../../scripts/no-network.mjs";

afterAll(blockNetwork());

// Node 24 + jsdom realm alignment: jsdom injects its own Blob/File/FormData while the
// test runtime's Request/Response (undici) is Node-native. A FormData holding a jsdom
// Blob/File fails undici's multipart parser on POST (the scoring seam tests). Align all
// three to Node's implementations so multipart serialization works on every Node version.
const nodeFormData = await new Response("a=1", {
  headers: { "content-type": "application/x-www-form-urlencoded" },
}).formData();
globalThis.Blob = NodeBlob as unknown as typeof Blob;
globalThis.File = NodeFile as unknown as typeof File;
globalThis.FormData = nodeFormData.constructor as typeof FormData;

// Files in the node environment skip the DOM helpers: loading them costs more than the tests.
if (typeof window !== "undefined") {
  await import("@testing-library/jest-dom/vitest");
  const { cleanup } = await import("@testing-library/react");
  // Mocks are auto-reset via vitest config (clearMocks, mockReset, restoreMocks)
  afterEach(() => cleanup());
}

if (typeof window !== "undefined") {
  // Mock window.matchMedia (required for many component tests)
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(), // Deprecated
      removeListener: vi.fn(), // Deprecated
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

// Mock IntersectionObserver (common for lazy loading, animations)
global.IntersectionObserver = class IntersectionObserver {
  constructor() {}
  disconnect() {}
  observe() {}
  unobserve() {}
  takeRecords() {
    return [];
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
} as any;

// Mock ResizeObserver (common for responsive components)
global.ResizeObserver = class ResizeObserver {
  constructor() {}
  disconnect() {}
  observe() {}
  unobserve() {}
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
} as any;

// Note: Do NOT mock fetch globally - mock per-test when needed
// Example per-test mock: global.fetch = vi.fn(() => Promise.resolve({ json: () => ({}) }))
