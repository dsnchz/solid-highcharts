import Highcharts from "highcharts";
import { type Component, createMemo, createSignal, Errored, Loading } from "solid-js";

import { createChart } from "../../index";

type Series = Highcharts.SeriesOptionsType[];

const SERIES: Series = [{ type: "line", name: "Sales", data: [1, 2, 3] }];

// Highcharts warns once per page when its accessibility module is missing; the lane fails on
// any console warning, so every chart turns that one off.
const ACCESSIBILITY: Highcharts.AccessibilityOptions = { enabled: false };

export type Scenario = {
  readonly name: string;
  readonly App: Component;
  /** Every chart the scenario created on the client, in creation order. */
  readonly charts: Highcharts.Chart[];
  /** How many charts the scenario renders. */
  readonly chartCount: number;
  /** Text the server rendered around the chart, which hydration must claim, not re-create. */
  readonly serverText: readonly string[];
  /** Changes the first chart's title after hydration: the hydrated chart must follow. */
  readonly retitle: (title: string) => void;
  /** Whether the chart's series are still loading after hydration (`afterHydrate` lands them). */
  readonly pendingSeries?: boolean;
  /**
   * Whether the server streams the page (`renderToStream`): it waits for the scenario's async
   * series and sends them with the markup, for the client to adopt.
   */
  readonly streamed?: boolean;
  /** Runs on the client once the placeholder is up: lands the pending series. */
  readonly afterHydrate?: () => void;
};

/**
 * Each call returns a fresh scenario, so the server and client halves never share state. The
 * real Highcharts, in both halves: the server imports it too, as an app's server bundle does.
 */
export const scenarios: readonly (() => Scenario)[] = [
  () => {
    const Chart = createChart(Highcharts);
    const charts: Highcharts.Chart[] = [];
    const [title, setTitle] = createSignal("Revenue");
    return {
      name: "options, class and style",
      charts,
      chartCount: 1,
      serverText: ["Quarterly report"],
      retitle: setTitle,
      App: () => (
        <main>
          <h2>Quarterly report</h2>
          <Chart
            class="sales"
            style={{ height: "300px" }}
            animation={false}
            accessibility={ACCESSIBILITY}
            title={{ text: title() }}
            // A function in the options: nothing may try to serialize them.
            tooltip={{ formatter: () => "tooltip" }}
            series={SERIES}
            onCreateChart={(chart) => charts.push(chart)}
          />
        </main>
      ),
    };
  },
  () => {
    const Chart = createChart(Highcharts);
    const charts: Highcharts.Chart[] = [];
    const [title, setTitle] = createSignal("First");
    return {
      name: "two charts between other content",
      charts,
      chartCount: 2,
      serverText: ["Before", "Between", "After"],
      retitle: setTitle,
      App: () => (
        <section>
          <p>Before</p>
          <Chart
            animation={false}
            accessibility={ACCESSIBILITY}
            title={{ text: title() }}
            series={SERIES}
            onCreateChart={(chart) => charts.push(chart)}
          />
          <p>Between</p>
          <Chart
            animation={false}
            accessibility={ACCESSIBILITY}
            title={{ text: "Second" }}
            series={SERIES}
            onCreateChart={(chart) => charts.push(chart)}
          />
          <p>After</p>
        </section>
      ),
    };
  },
  () => {
    const Chart = createChart(Highcharts);
    const charts: Highcharts.Chart[] = [];
    const [title, setTitle] = createSignal("Boundaries");
    return {
      name: "inside Errored and Loading boundaries",
      charts,
      chartCount: 1,
      serverText: ["Dashboard"],
      retitle: setTitle,
      App: () => (
        <Errored fallback={(error) => <p>{String(error())}</p>}>
          <Loading fallback={<p>loading</p>}>
            <h2>Dashboard</h2>
            <Chart
              animation={false}
              accessibility={ACCESSIBILITY}
              title={{ text: title() }}
              series={SERIES}
              onCreateChart={(chart) => charts.push(chart)}
            />
          </Loading>
        </Errored>
      ),
    };
  },
  () => {
    const Chart = createChart(Highcharts);
    const charts: Highcharts.Chart[] = [];
    const [title, setTitle] = createSignal("Latency");
    // Never lands on the server; the client lands it after hydration (afterHydrate).
    const request = Promise.withResolvers<Series>();
    return {
      name: "async series that land after hydration",
      charts,
      chartCount: 1,
      serverText: ["Live data"],
      retitle: setTitle,
      pendingSeries: true,
      afterHydrate: () => request.resolve(SERIES),
      App: () => {
        const series = createMemo(() => request.promise);
        return (
          <article>
            <h2>Live data</h2>
            <Chart
              animation={false}
              accessibility={ACCESSIBILITY}
              loading={{ showDuration: 0, hideDuration: 0 }}
              title={{ text: title() }}
              series={series()}
              onCreateChart={(chart) => charts.push(chart)}
            />
          </article>
        );
      },
    };
  },
  () => {
    const Chart = createChart(Highcharts);
    const charts: Highcharts.Chart[] = [];
    const [title, setTitle] = createSignal("Orders");
    return {
      name: "async series the server resolved and streamed",
      charts,
      chartCount: 1,
      serverText: ["Streamed data"],
      retitle: setTitle,
      streamed: true,
      App: () => {
        // Answered on the server only. In the browser the request never answers, so the chart
        // can only have series if the client adopted the ones the server sent.
        const series = createMemo(() =>
          typeof window === "undefined"
            ? Promise.resolve(SERIES)
            : Promise.withResolvers<Series>().promise,
        );
        return (
          <article>
            <h2>Streamed data</h2>
            <Chart
              animation={false}
              accessibility={ACCESSIBILITY}
              title={{ text: title() }}
              series={series()}
              onCreateChart={(chart) => charts.push(chart)}
            />
          </article>
        );
      },
    };
  },
];
