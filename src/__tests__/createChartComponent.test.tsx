import { render, waitFor } from "@solidjs/testing-library";
import type * as Highcharts from "highcharts";
import { createMemo, createSignal, Errored, flush } from "solid-js";
import { beforeEach, describe, expect, onTestFinished, test, vi } from "vitest";

import { createChartComponent, type HighchartsConstructor } from "../createChartComponent";
import type { HighchartsModule } from "../types";

// Mock Highcharts
const mockChart = {
  update: vi.fn(),
  destroy: vi.fn(),
  container: {} as HTMLElement,
  options: {} as Highcharts.Options,
  series: [],
  addSeries: vi.fn(),
  removeSeries: vi.fn(),
  redraw: vi.fn(),
  reflow: vi.fn(),
  exportChart: vi.fn(),
  print: vi.fn(),
  getSVG: vi.fn(),
  getCSV: vi.fn(),
  getTable: vi.fn(),
  setTitle: vi.fn(),
  setSize: vi.fn(),
  showLoading: vi.fn(),
  hideLoading: vi.fn(),
} as Partial<Highcharts.Chart> as Highcharts.Chart;

const MockHighchartsModule = {
  chart: vi.fn((_container, _options, _onCreateChart) => {
    _onCreateChart?.(mockChart);
    return mockChart;
  }),
  stockChart: vi.fn(() => mockChart),
  mapChart: vi.fn(() => mockChart),
  ganttChart: vi.fn(() => mockChart),
  Chart: vi.fn(() => mockChart),
  SVGRenderer: vi.fn(),
  VMLRenderer: vi.fn(),
  color: vi.fn(),
  dateFormat: vi.fn(),
  numberFormat: vi.fn(),
  merge: vi.fn(),
  extend: vi.fn(),
  each: vi.fn(),
  pick: vi.fn(),
  wrap: vi.fn(),
  addEvent: vi.fn(),
  removeEvent: vi.fn(),
  fireEvent: vi.fn(),
  animate: vi.fn(),
  stop: vi.fn(),
  getOptions: vi.fn(),
  setOptions: vi.fn(),
  // Add version to satisfy type requirements
  version: "12.0.0",
} as unknown as HighchartsModule;

describe("createChartComponent", () => {
  let defaultOptions: Highcharts.Options;
  let ref: HTMLDivElement | undefined;

  beforeEach(() => {
    vi.resetAllMocks();
    ref = undefined;
    defaultOptions = {
      title: { text: "Test Chart" },
      series: [{ type: "line", data: [1, 2, 3] }],
    };
  });

  test("throws when passing invalid constructor", () => {
    expect(() =>
      createChartComponent(MockHighchartsModule, "invalidConstructor" as HighchartsConstructor),
    ).toThrow();
  });

  test("can render using chart constructor", () => {
    const Chart = createChartComponent(MockHighchartsModule);

    const { container } = render(() => <Chart {...defaultOptions} ref={(c) => (ref = c)} />);

    expect(container).toBeInTheDocument();
    expect(MockHighchartsModule.chart).toHaveBeenCalledWith(ref, defaultOptions, undefined);
  });

  test("can render using stockChart constructor", () => {
    const StockChart = createChartComponent(MockHighchartsModule, "stockChart");

    const { container } = render(() => <StockChart {...defaultOptions} ref={(c) => (ref = c)} />);

    expect(container).toBeInTheDocument();
    expect(MockHighchartsModule.stockChart).toHaveBeenCalledWith(ref, defaultOptions, undefined);
  });

  test("can render using mapChart constructor", () => {
    const MapChart = createChartComponent(MockHighchartsModule, "mapChart");

    const { container } = render(() => <MapChart {...defaultOptions} ref={(c) => (ref = c)} />);

    expect(container).toBeInTheDocument();
    expect(MockHighchartsModule.mapChart).toHaveBeenCalledWith(ref, defaultOptions, undefined);
  });

  test("can render using ganttChart constructor", () => {
    const GanttChart = createChartComponent(MockHighchartsModule, "ganttChart");

    const { container } = render(() => <GanttChart {...defaultOptions} ref={(c) => (ref = c)} />);

    expect(container).toBeInTheDocument();
    expect(MockHighchartsModule.ganttChart).toHaveBeenCalledWith(ref, defaultOptions, undefined);
  });

  test("creates the chart in a connected container", () => {
    const Chart = createChartComponent(MockHighchartsModule);
    let connected: boolean | undefined;
    vi.mocked(MockHighchartsModule.chart).mockImplementation((target) => {
      connected = (target as HTMLElement).isConnected;
      return mockChart;
    });

    render(() => <Chart {...defaultOptions} />);

    expect(connected).toBe(true);
  });

  test("applies the base class, a custom class and style to the container", () => {
    const Chart = createChartComponent(MockHighchartsModule);

    const { container } = render(() => (
      <>
        <Chart {...defaultOptions} />
        <Chart {...defaultOptions} class="custom-class" style={{ height: "400px" }} />
      </>
    ));

    const [plain, styled] = container.children as unknown as [HTMLElement, HTMLElement];
    expect(plain.className).toBe("solid-highcharts");
    expect(styled.className).toBe("solid-highcharts custom-class");
    expect(styled.style.height).toBe("400px");
  });

  test("updates the container's class and style without touching the chart", () => {
    const Chart = createChartComponent(MockHighchartsModule);
    const [className, setClassName] = createSignal("first");
    const [height, setHeight] = createSignal("400px");

    const { container } = render(() => (
      <Chart {...defaultOptions} class={className()} style={{ height: height() }} />
    ));
    const chartContainer = container.firstChild as HTMLElement;

    setClassName("second");
    flush();
    expect(chartContainer.className).toBe("solid-highcharts second");
    expect(chartContainer.style.height).toBe("400px");

    setHeight("500px");
    flush();
    expect(chartContainer.className).toBe("solid-highcharts second");
    expect(chartContainer.style.height).toBe("500px");

    expect(mockChart.update).not.toHaveBeenCalled();
  });

  test("passes the container to a variable ref and to every ref in an array", () => {
    const Chart = createChartComponent(MockHighchartsModule);
    let variableRef: HTMLDivElement | undefined;
    const arrayRefs: HTMLDivElement[] = [];

    render(() => (
      <>
        <Chart {...defaultOptions} class="variable-ref" ref={variableRef} />
        <Chart
          {...defaultOptions}
          class="array-ref"
          ref={[(el: HTMLDivElement) => arrayRefs.push(el), [(el) => arrayRefs.push(el)]]}
        />
      </>
    ));

    expect(variableRef).toHaveClass("variable-ref");
    expect(arrayRefs).toHaveLength(2);
    for (const el of arrayRefs) expect(el).toHaveClass("array-ref");
  });

  test("updates the chart when an option changes, and not on mount", () => {
    const Chart = createChartComponent(MockHighchartsModule);
    const [title, setTitle] = createSignal("First");

    render(() => <Chart series={defaultOptions.series} title={{ text: title() }} />);

    expect(MockHighchartsModule.chart).toHaveBeenCalledTimes(1);
    expect(mockChart.update).not.toHaveBeenCalled();

    setTitle("Second");
    // Solid 2 applies writes on the next flush; drain it to assert synchronously.
    flush();

    expect(MockHighchartsModule.chart).toHaveBeenCalledTimes(1);
    expect(mockChart.update).toHaveBeenCalledTimes(1);
    expect(mockChart.update).toHaveBeenCalledWith(
      { series: defaultOptions.series, title: { text: "Second" } },
      true,
      true,
      true,
    );
  });

  test("updates with the animation prop, which is not a chart option", () => {
    const Chart = createChartComponent(MockHighchartsModule);
    const [animation, setAnimation] = createSignal<boolean | { duration: number } | undefined>(
      false,
    );

    render(() => <Chart {...defaultOptions} animation={animation()} />);

    expect(MockHighchartsModule.chart).toHaveBeenCalledWith(
      expect.anything(),
      defaultOptions,
      undefined,
    );

    setAnimation({ duration: 250 });
    flush();
    expect(mockChart.update).toHaveBeenLastCalledWith(defaultOptions, true, true, {
      duration: 250,
    });

    // An explicit `undefined` falls back to the default, as if the prop was omitted.
    setAnimation(undefined);
    flush();
    expect(mockChart.update).toHaveBeenLastCalledWith(defaultOptions, true, true, true);
  });

  test("callbacks Highcharts runs may read signals without a Solid diagnostic", () => {
    const Chart = createChartComponent(MockHighchartsModule);
    const [label, setLabel] = createSignal("first");
    const seen: string[] = [];
    const readLabel = () => {
      seen.push(label());
    };
    // Highcharts runs `onCreateChart` and chart event handlers inside its own calls.
    vi.mocked(mockChart.update).mockImplementation((options) => {
      (options.chart?.events?.redraw as (() => void) | undefined)?.();
    });
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    onTestFinished(() => warn.mockRestore());

    render(() => (
      <Chart
        {...defaultOptions}
        title={{ text: label() }}
        chart={{ events: { redraw: readLabel } }}
        onCreateChart={readLabel}
      />
    ));
    setLabel("second");
    flush();

    expect(seen).toEqual(["first", "second"]);
    expect(warn).not.toHaveBeenCalled();
  });

  test("creates the chart once an async option resolves, then updates it on a refetch", async () => {
    const Chart = createChartComponent(MockHighchartsModule);
    const pending = [
      Promise.withResolvers<Highcharts.SeriesOptionsType[]>(),
      Promise.withResolvers<Highcharts.SeriesOptionsType[]>(),
    ] as const;
    const [request, setRequest] = createSignal<0 | 1>(0);
    const series = createMemo(() => pending[request()].promise);

    render(() => <Chart title={defaultOptions.title} series={series()} />);

    expect(MockHighchartsModule.chart).not.toHaveBeenCalled();

    pending[0].resolve([{ type: "line", data: [1] }]);
    await waitFor(() => expect(MockHighchartsModule.chart).toHaveBeenCalledTimes(1));
    expect(MockHighchartsModule.chart).toHaveBeenCalledWith(
      expect.anything(),
      { title: defaultOptions.title, series: [{ type: "line", data: [1] }] },
      undefined,
    );

    setRequest(1);
    flush();
    // The chart keeps its current data while the refetch is pending.
    expect(mockChart.update).not.toHaveBeenCalled();

    pending[1].resolve([{ type: "line", data: [2] }]);
    await waitFor(() => expect(mockChart.update).toHaveBeenCalledTimes(1));
    expect(mockChart.update).toHaveBeenCalledWith(
      { title: defaultOptions.title, series: [{ type: "line", data: [2] }] },
      true,
      true,
      true,
    );
    expect(MockHighchartsModule.chart).toHaveBeenCalledTimes(1);
  });

  test("sends a rejected async option to the nearest Errored boundary", async () => {
    const Chart = createChartComponent(MockHighchartsModule);
    const series = createMemo(() =>
      Promise.reject<Highcharts.SeriesOptionsType[]>(new Error("failed to load series")),
    );

    const { findByText } = render(() => (
      <Errored fallback={(error) => <p>{(error() as Error).message}</p>}>
        <Chart series={series()} />
      </Errored>
    ));

    expect(await findByText("failed to load series")).toBeInTheDocument();
    expect(MockHighchartsModule.chart).not.toHaveBeenCalled();
  });

  test("destroys the chart when unmounting", () => {
    const Chart = createChartComponent(MockHighchartsModule, "chart");
    let chartInstance!: Highcharts.Chart;
    const onCreateChart = vi.fn((c) => {
      chartInstance = c;
    });

    const { container, unmount } = render(() => (
      <Chart {...defaultOptions} ref={(c) => (ref = c)} onCreateChart={onCreateChart} />
    ));

    expect(container).toBeInTheDocument();
    expect(MockHighchartsModule.chart).toHaveBeenCalledWith(ref, defaultOptions, onCreateChart);

    expect(chartInstance).toBeDefined();

    unmount();

    expect(chartInstance.destroy).toHaveBeenCalledTimes(1);
  });

  test("unmounting before the chart is created destroys nothing", () => {
    const Chart = createChartComponent(MockHighchartsModule);
    const series = createMemo(
      () => Promise.withResolvers<Highcharts.SeriesOptionsType[]>().promise,
    );

    const { unmount } = render(() => <Chart series={series()} />);
    unmount();

    expect(MockHighchartsModule.chart).not.toHaveBeenCalled();
    expect(mockChart.destroy).not.toHaveBeenCalled();
  });
});
