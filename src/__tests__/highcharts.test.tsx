import { render } from "@solidjs/testing-library";
import Highcharts from "highcharts";
import { createSignal, flush } from "solid-js";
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
});
