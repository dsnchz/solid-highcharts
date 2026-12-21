import { mkdirSync, writeFileSync } from "node:fs";

import { renderToStream, renderToString } from "@solidjs/web";
import { afterEach, beforeEach, describe, expect, type MockInstance, test, vi } from "vitest";

import { artifactPath, artifactsDir } from "./artifacts";
import { type Scenario, scenarios } from "./scenarios";

/** The page as the server sends it: at once, or streamed until its async values have landed. */
const renderPage = (scenario: Scenario): string | Promise<string> => {
  if (!scenario.streamed) return renderToString(() => <scenario.App />);

  const { promise, resolve } = Promise.withResolvers<string>();
  let html = "";
  renderToStream(() => <scenario.App />).pipe({
    write: (chunk: string) => (html += chunk),
    end: () => resolve(html),
  });
  return promise;
};

/**
 * Server half of the hydration lane (vite.config.hydration-server.ts): renders every scenario
 * and writes the markup hydrate.hydration.test.tsx hydrates with the client build of the same
 * source. `bun run test:hydration` runs this half first.
 */
describe("hydration lane: server render", () => {
  mkdirSync(artifactsDir, { recursive: true });

  // The dev server build warns on impure renders (a signal written on the server).
  let warn: MockInstance<typeof console.warn>;
  let error: MockInstance<typeof console.error>;
  beforeEach(() => {
    warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    error = vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    expect(warn.mock.calls.map((args) => String(args[0]).split("\n")[0])).toEqual([]);
    expect(error.mock.calls.map((args) => String(args[0]).split("\n")[0])).toEqual([]);
    warn.mockRestore();
    error.mockRestore();
  });

  for (const make of scenarios) {
    const scenario = make();
    test(scenario.name, async () => {
      const html = await renderPage(scenario);

      expect(html).toContain("_hk=");
      // One container per chart, and nothing of Highcharts': the chart is client-only.
      expect(html.match(/class="solid-highcharts/g)).toHaveLength(scenario.chartCount);
      expect(html).not.toContain("highcharts-container");
      for (const text of scenario.serverText) expect(html).toContain(text);
      expect(scenario.charts).toEqual([]);
      // Streamed: the series' values travel with the markup.
      if (scenario.streamed) expect(html).toContain('name:"Sales"');

      writeFileSync(artifactPath(scenario.name), html);
    });
  }
});
