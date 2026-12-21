import { render } from "@solidjs/testing-library";
import type * as Highcharts from "highcharts";
import { createSignal, flush } from "solid-js";
import { beforeEach, describe, expect, test, vi } from "vitest";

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
  // Highcharts' registry of live charts.
  charts: [],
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

  test("a prop that becomes undefined is left out of the update", () => {
    const Chart = createChartComponent(MockHighchartsModule);
    const [subtitle, setSubtitle] = createSignal<Highcharts.SubtitleOptions | undefined>({
      text: "Shown",
    });

    render(() => <Chart {...defaultOptions} subtitle={subtitle()} />);

    expect(MockHighchartsModule.chart).toHaveBeenCalledWith(
      expect.anything(),
      { ...defaultOptions, subtitle: { text: "Shown" } },
      undefined,
    );

    setSubtitle(undefined);
    flush();

    // Not `subtitle: undefined`: Highcharts throws on that for some options.
    expect(vi.mocked(mockChart.update).mock.calls[0]![0]).toStrictEqual(defaultOptions);
  });

  // The assertion on diagnostics is setupTests.ts's: it fails any test that logs one.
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
});
