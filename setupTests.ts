import "@testing-library/jest-dom/vitest";

import { afterEach, beforeEach, expect, type MockInstance, vi } from "vitest";

// Solid's dev runtime reports misuse (an untracked read, async outside a boundary, a caught
// reactive read, ...) on the console, tagged with a code such as [STRICT_READ_UNTRACKED]. The
// library must never cause one, so any test that logs one fails.
const DIAGNOSTIC = /^\[[A-Z][A-Z_]+\]/;

let warn: MockInstance<typeof console.warn>;
let error: MockInstance<typeof console.error>;

beforeEach(() => {
  warn = vi.spyOn(console, "warn");
  error = vi.spyOn(console, "error");
});

afterEach(() => {
  const diagnostics = [...warn.mock.calls, ...error.mock.calls]
    .map((args) => String(args[0]).split("\n")[0]!)
    .filter((message) => DIAGNOSTIC.test(message));
  warn.mockRestore();
  error.mockRestore();
  expect(diagnostics).toEqual([]);
});
