// eslint-disable-next-line simple-import-sort/imports
import Highcharts from "highcharts";
// A module registers itself with the Highcharts imported before it.
import "highcharts/modules/no-data-to-display";
import HighchartsStock from "highcharts/highstock";

import { render, waitFor } from "@solidjs/testing-library";
import { createMemo, createSignal, Errored, flush } from "solid-js";
import { describe, expect, test, vi } from "vitest";

import { createChart, createStockChart } from "../index";

type Series = Highcharts.SeriesOptionsType[];

// Highcharts warns once per page when its accessibility module is missing.
const ACCESSIBILITY: Highcharts.AccessibilityOptions = { enabled: false };

/** The charts Highcharts holds on to: it keeps every chart in a registry until it is destroyed. */
const liveCharts = (module: { charts: (Highcharts.Chart | undefined)[] } = Highcharts) =>
  module.charts.filter(Boolean).length;

// The real library, not a mock: CI runs this against every supported Highcharts major.
describe("with real Highcharts", () => {
  test("creates, updates and destroys a chart", () => {
    const Chart = createChart(Highcharts);
    const [title, setTitle] = createSignal("First");
    const [data, setData] = createSignal([1, 2, 3]);
    let chart!: Highcharts.Chart;

    const { container, unmount } = render(() => (
      <Chart
        animation={false}
        accessibility={ACCESSIBILITY}
        title={{ text: title() }}
        series={[{ type: "line", data: data() }]}
        onCreateChart={(created) => (chart = created)}
      />
    ));

    expect(container.querySelector("svg.highcharts-root")).toBeInTheDocument();
    expect(container.querySelector(".highcharts-title")).toHaveTextContent("First");
    expect(chart.series[0]?.points.map((point) => point.y)).toEqual([1, 2, 3]);

    setTitle("Second");
    setData([4, 5]);
    flush();

    expect(container.querySelector(".highcharts-title")).toHaveTextContent("Second");
    expect(chart.series[0]?.points.map((point) => point.y)).toEqual([4, 5]);

    unmount();

    // A destroyed chart leaves an empty slot in Highcharts' registry.
    expect(Highcharts.charts[chart.index]).toBeUndefined();
  });

  test("async series: a placeholder under the loading label, then the chart itself", async () => {
    const Chart = createChart(Highcharts);
    const pending = Promise.withResolvers<Series>();
    const series = createMemo(() => pending.promise);
    const onCreateChart = vi.fn<Highcharts.ChartCallbackFunction>();
    const onLoad = vi.fn();
    const before = liveCharts();

    const { container, unmount } = render(() => (
      <Chart
        animation={false}
        accessibility={ACCESSIBILITY}
        chart={{ events: { load: onLoad } }}
        title={{ text: "Async" }}
        series={series()}
        onCreateChart={onCreateChart}
      />
    ));

    // The placeholder: the chart's own frame, without series, under Highcharts' loading label.
    expect(container.querySelector(".highcharts-title")).toHaveTextContent("Async");
    expect(container.querySelector(".highcharts-loading")).toHaveTextContent("Loading...");
    expect(container.querySelectorAll(".highcharts-series")).toHaveLength(0);
    // It is not the chart: neither the callback nor the chart's events see it.
    expect(onCreateChart).not.toHaveBeenCalled();
    expect(onLoad).not.toHaveBeenCalled();

    pending.resolve([{ type: "line", data: [1, 2, 3] }]);
    await waitFor(() => expect(onCreateChart).toHaveBeenCalledTimes(1));

    const chart = onCreateChart.mock.calls[0]![0];
    expect(chart.series[0]?.points.map((point) => point.y)).toEqual([1, 2, 3]);
    expect(onLoad).toHaveBeenCalledTimes(1);
    expect(container.querySelector(".highcharts-loading")).not.toBeInTheDocument();
    // One chart in the container and in Highcharts' registry: the placeholder is gone.
    expect(container.querySelectorAll(".highcharts-container")).toHaveLength(1);
    expect(liveCharts()).toBe(before + 1);

    unmount();
    expect(liveCharts()).toBe(before);
  });

  test("async bar series come out inverted, as they do when passed synchronously", async () => {
    const Chart = createChart(Highcharts);
    const bars: Series = [{ type: "bar", data: [1, 2, 3] }];
    const pending = Promise.withResolvers<Series>();
    const series = createMemo(() => pending.promise);
    let sync!: Highcharts.Chart;
    let async!: Highcharts.Chart;

    render(() => (
      <>
        <Chart
          animation={false}
          accessibility={ACCESSIBILITY}
          series={bars}
          onCreateChart={(created) => (sync = created)}
        />
        <Chart
          animation={false}
          accessibility={ACCESSIBILITY}
          series={series()}
          onCreateChart={(created) => (async = created)}
        />
      </>
    ));

    pending.resolve(bars);
    await waitFor(() => expect(async).toBeDefined());

    // Highcharts decides a chart's orientation from its series when it creates the chart.
    expect(sync.inverted).toBe(true);
    expect(async.inverted).toBe(true);
  });

  test("async series that come back empty leave the no-data label showing", async () => {
    const Chart = createChart(Highcharts);
    const pending = Promise.withResolvers<Series>();
    const series = createMemo(() => pending.promise);
    const onCreateChart = vi.fn<Highcharts.ChartCallbackFunction>();

    const { container } = render(() => (
      <Chart
        animation={false}
        accessibility={ACCESSIBILITY}
        series={series()}
        onCreateChart={onCreateChart}
      />
    ));

    pending.resolve([]);
    await waitFor(() => expect(onCreateChart).toHaveBeenCalledTimes(1));

    expect(container.querySelector(".highcharts-no-data")).toHaveTextContent("No data to display");
  });

  test("a prop that becomes undefined leaves its option as it was", () => {
    const StockChart = createStockChart(HighchartsStock);
    const [navigator, setNavigator] = createSignal<Highcharts.NavigatorOptions | undefined>({
      enabled: true,
    });
    let chart!: Highcharts.Chart;

    const { queryByText } = render(() => (
      <Errored fallback={(error) => <p>failed: {String(error())}</p>}>
        <StockChart
          animation={false}
          accessibility={ACCESSIBILITY}
          navigator={navigator()}
          series={[{ type: "line", data: [1, 2, 3] }]}
          onCreateChart={(created) => (chart = created)}
        />
      </Errored>
    ));

    // Highcharts itself throws when it is handed `navigator: undefined`.
    setNavigator(undefined);
    flush();

    expect(queryByText(/failed/)).not.toBeInTheDocument();
    expect(chart.options.navigator?.enabled).toBe(true);
  });

  test("a chart Highcharts fails to create leaves nothing behind in its registry", async () => {
    const Chart = createChart(Highcharts);
    const before = liveCharts();
    let reset!: () => void;

    const { findByText, unmount } = render(() => (
      <Errored
        fallback={(error, onReset) => {
          reset = onReset;
          return <p>failed: {String(error())}</p>;
        }}
      >
        {/* The sankey module is not imported: Highcharts throws its error #17. */}
        <Chart accessibility={ACCESSIBILITY} series={[{ type: "sankey", data: [] }]} />
      </Errored>
    ));

    expect(await findByText(/failed/)).toBeInTheDocument();
    expect(liveCharts()).toBe(before);

    // Nor does a retry that fails again.
    reset();
    flush();
    expect(liveCharts()).toBe(before);

    unmount();
    expect(liveCharts()).toBe(before);
  });
});
