import { existsSync, readFileSync } from "node:fs";

import { waitFor } from "@solidjs/testing-library";
import { hydrate } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach, describe, expect, test, vi } from "vitest";

import { artifactPath } from "./artifacts";
import { scenarios } from "./scenarios";

/**
 * Client half of the hydration lane (vite.config.hydration.ts): hydrates the markup
 * render.hydration.server.test.tsx wrote, with the hydratable client build of the same source.
 *
 * 1. Hydration neither warns nor errors (the dev runtime warns on a claim mismatch).
 * 2. The server's elements are claimed, not re-created; the only new DOM is the charts, inside
 *    the server's chart containers.
 * 3. Each chart is created in its server-rendered container.
 * 4. Series still pending after hydration show the placeholder under the loading label, and
 *    the chart replaces it when they land.
 * 5. Series the server streamed are adopted: the chart is created with them, with no
 *    placeholder, although the client's own request for them never answers.
 * 6. The hydrated chart is live: a signal changes its title.
 */

const loadArtifact = (name: string): string => {
  const file = artifactPath(name);
  if (!existsSync(file)) {
    throw new Error(`Missing server markup for "${name}": run bun run test:hydration.`);
  }
  return readFileSync(file, "utf-8");
};

const allNodes = (root: Node): Node[] => {
  const out: Node[] = [];
  const walk = (node: Node) => {
    for (let child = node.firstChild; child; child = child.nextSibling) {
      out.push(child);
      walk(child);
    }
  };
  walk(root);
  return out;
};

describe("hydration lane: client hydrate", () => {
  let dispose: (() => void) | undefined;
  let host: HTMLDivElement | undefined;
  afterEach(() => {
    dispose?.();
    dispose = undefined;
    host?.remove();
  });

  for (const make of scenarios) {
    const scenario = make();
    test(scenario.name, async () => {
      const current = document.createElement("div");
      host = current;
      document.body.appendChild(current);
      // The bootstrap the hydration script installs in a real page.
      Reflect.set(globalThis, "_$HY", { events: [], completed: new WeakSet(), r: {}, fe() {} });
      current.innerHTML = loadArtifact(scenario.name);
      // A browser runs the server's inline scripts (they tell the client which <Loading>
      // boundaries rendered a fallback); scripts inserted with innerHTML never run, so run them.
      for (const script of current.querySelectorAll("script")) {
        new Function(script.textContent ?? "")();
      }

      const serverNodes = new Set(allNodes(current));
      const containers = [...current.querySelectorAll<HTMLElement>(".solid-highcharts")];
      expect(containers).toHaveLength(scenario.chartCount);

      const warn = vi.spyOn(console, "warn");
      const error = vi.spyOn(console, "error");
      try {
        dispose = hydrate(() => <scenario.App />, current);
        flush();

        // (4) the placeholder, in the server's container: not a chart `onCreateChart` sees
        const loading = () => containers[0]!.querySelector<HTMLElement>(".highcharts-loading");
        if (scenario.pendingSeries) {
          await waitFor(() => expect(loading()).toHaveTextContent("Loading..."));
          expect(scenario.charts).toEqual([]);
          scenario.afterHydrate?.();
        }
        // (5) a streamed scenario gets here without its own request ever answering
        await waitFor(() => expect(scenario.charts).toHaveLength(scenario.chartCount));

        // (2) claimed: the server's containers and the content around them are the live elements
        expect([...current.querySelectorAll(".solid-highcharts")]).toEqual(containers);
        for (const text of scenario.serverText) expect(current.textContent).toContain(text);
        const created = allNodes(current).filter(
          (node) =>
            !serverNodes.has(node) &&
            !(node.nodeType === 3 && node.nodeValue === "") &&
            !containers.some((container) => container.contains(node)),
        );
        expect(created.map((node) => node.nodeName)).toEqual([]);

        // (3) each chart is in its server-rendered container, in document order
        expect(scenario.charts.map((chart) => chart.container.parentElement)).toEqual(containers);

        // The chart has its series from the start, and one chart per container: no placeholder.
        expect(scenario.charts[0]!.series).toHaveLength(1);
        expect(loading()).toBeNull();
        for (const container of containers) {
          expect(container.querySelectorAll(".highcharts-container")).toHaveLength(1);
        }

        // (6) live
        scenario.retitle("Hydrated");
        flush();
        expect(containers[0]!.querySelector(".highcharts-title")).toHaveTextContent("Hydrated");

        // (1)
        expect(warn.mock.calls.map((args) => String(args[0]))).toEqual([]);
        expect(error.mock.calls.map((args) => String(args[0]))).toEqual([]);
      } finally {
        warn.mockRestore();
        error.mockRestore();
      }
    });
  }
});
