import { render, waitFor } from "@solidjs/testing-library";
import Highcharts from "highcharts";
import { createMemo, createSignal, flush } from "solid-js";
import { describe, expect, test } from "vitest";

import { createChart } from "../index";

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

  test("shows its loading label until async series land, then draws them", async () => {
    const Chart = createChart(Highcharts);
    const pending = Promise.withResolvers<Highcharts.SeriesOptionsType[]>();
    const series = createMemo(() => pending.promise);
    let chart!: Highcharts.Chart;

    const { container } = render(() => (
      <Chart
        animation={false}
        loading={{ showDuration: 0, hideDuration: 0 }}
        title={{ text: "Async" }}
        series={series()}
        onCreateChart={(created) => (chart = created)}
      />
    ));

    // The chart is there, without series, under Highcharts' loading label.
    expect(container.querySelector(".highcharts-title")).toHaveTextContent("Async");
    expect(chart.series).toHaveLength(0);
    expect(container.querySelector(".highcharts-loading")).toHaveTextContent("Loading...");
    expect(container.querySelector<HTMLElement>(".highcharts-loading")?.style.opacity).not.toBe(
      "0",
    );

    pending.resolve([{ type: "line", data: [1, 2, 3] }]);
    await waitFor(() => expect(chart.series).toHaveLength(1));

    expect(chart.series[0]?.points.map((point) => point.y)).toEqual([1, 2, 3]);
    // Highcharts 12 fades the label out even with a hideDuration of 0.
    await waitFor(() =>
      expect(container.querySelector<HTMLElement>(".highcharts-loading")?.style.opacity).toBe("0"),
    );
  });
});
