import { render, waitFor } from "@solidjs/testing-library";
import type * as Highcharts from "highcharts";
import { createMemo, createSignal, Errored, flush, Loading, Show } from "solid-js";
import { describe, expect, type Mock, test, vi } from "vitest";

import { createChartComponent } from "../createChartComponent";
import type { HighchartsModule } from "../types";

type Series = Highcharts.SeriesOptionsType[];

const line = (...data: number[]): Series => [{ type: "line", data }];

/**
 * A chart component over a mocked Highcharts. `create` is the chart constructor; `charts` holds
 * what it returned, in order, each with whether its container was in the document at the time.
 */
const setup = () => {
  const charts: {
    readonly update: Mock;
    readonly destroy: Mock;
    readonly showLoading: Mock;
    readonly connected: boolean;
  }[] = [];
  const create = vi.fn(
    (
      container: HTMLElement,
      _options: Highcharts.Options,
      _callback?: Highcharts.ChartCallbackFunction,
    ) => {
      const chart = {
        update: vi.fn(),
        destroy: vi.fn(),
        showLoading: vi.fn(),
        connected: container.isConnected,
      };
      charts.push(chart);
      return chart;
    },
  );
  const Chart = createChartComponent({
    chart: create,
    charts: [],
  } as unknown as HighchartsModule);
  return { Chart, create, charts };
};

/** An async source whose requests the test settles by hand. */
const createSource = <T,>() => {
  const requests: PromiseWithResolvers<T>[] = [];
  const [request, setRequest] = createSignal(0);
  const value = createMemo(() => {
    request();
    const pending = Promise.withResolvers<T>();
    requests.push(pending);
    return pending.promise;
  });
  return {
    value,
    refetch: () => {
      setRequest((n) => n + 1);
      // Solid 2 applies writes on the next flush; drain it so the new request exists.
      flush();
    },
    /** The request in flight. */
    get current() {
      return requests.at(-1)!;
    },
    get count() {
      return requests.length;
    },
  };
};

/** An `<Errored>` fallback that shows the message and hands out `reset`. */
const createFallback = () => {
  let reset!: () => void;
  return {
    fallback: (error: () => unknown, onReset: () => void) => {
      reset = onReset;
      return <p>{(error() as Error).message}</p>;
    },
    reset: () => reset(),
  };
};

describe("async options", () => {
  test("pending series: a placeholder under the loading label, replaced by the chart", async () => {
    const { Chart, create, charts } = setup();
    const series = createSource<Series>();
    const onCreateChart = vi.fn();

    render(() => (
      <Chart title={{ text: "Sales" }} series={series.value()} onCreateChart={onCreateChart} />
    ));

    // The placeholder, in the same pass as the render: the options without series, and without
    // the callback. `chart.events` is cleared, so the chart's own events do not see it either.
    expect(create).toHaveBeenCalledTimes(1);
    expect(create.mock.calls[0]!.slice(1)).toStrictEqual([
      { title: { text: "Sales" }, chart: { events: undefined } },
      undefined,
    ]);
    expect(charts[0]!.showLoading).toHaveBeenCalledTimes(1);

    series.current.resolve(line(1, 2));
    await waitFor(() => expect(create).toHaveBeenCalledTimes(2));

    // The chart: created with everything, never updated into shape.
    expect(charts[0]!.destroy).toHaveBeenCalledTimes(1);
    expect(create.mock.calls[1]!.slice(1)).toStrictEqual([
      { title: { text: "Sales" }, series: line(1, 2) },
      onCreateChart,
    ]);
    expect(charts[1]!.showLoading).not.toHaveBeenCalled();
    expect(charts[1]!.update).not.toHaveBeenCalled();
  });

  test("an option that changes while the series load replaces the placeholder", () => {
    const { Chart, create, charts } = setup();
    const series = createSource<Series>();
    const [title, setTitle] = createSignal("First");

    render(() => <Chart title={{ text: title() }} series={series.value()} />);
    setTitle("Second");
    flush();

    expect(create).toHaveBeenCalledTimes(2);
    expect(charts[0]!.destroy).toHaveBeenCalledTimes(1);
    expect(create.mock.calls[1]![1]).toEqual({ title: { text: "Second" }, chart: {} });
    expect(charts[1]!.showLoading).toHaveBeenCalledTimes(1);
  });

  test("a refetch keeps the chart and its series, without the loading label", async () => {
    const { Chart, create, charts } = setup();
    const series = createSource<Series>();

    render(() => <Chart series={series.value()} />);
    series.current.resolve(line(1));
    await waitFor(() => expect(create).toHaveBeenCalledTimes(2));
    const chart = charts[1]!;

    series.refetch();
    expect(series.count).toBe(2);
    // Nothing reaches the chart while the refetch is pending.
    expect(chart.update).not.toHaveBeenCalled();

    series.current.resolve(line(2));
    await waitFor(() => expect(chart.update).toHaveBeenCalledTimes(1));

    expect(chart.update).toHaveBeenCalledWith({ series: line(2) }, true, true, true);
    expect(chart.showLoading).not.toHaveBeenCalled();
    expect(chart.destroy).not.toHaveBeenCalled();
    expect(create).toHaveBeenCalledTimes(2);
  });

  test("an async source attached to a chart that already exists is a refetch: no placeholder", async () => {
    const { Chart, create, charts } = setup();
    const series = createSource<Series>();
    const [enabled, setEnabled] = createSignal(false);

    render(() => <Chart series={enabled() ? series.value() : undefined} />);

    // No series yet, by the app's own choice: this is the chart, not a placeholder.
    expect(create).toHaveBeenCalledTimes(1);
    expect(charts[0]!.showLoading).not.toHaveBeenCalled();

    setEnabled(true);
    flush();
    expect(charts[0]!.showLoading).not.toHaveBeenCalled();
    expect(charts[0]!.update).not.toHaveBeenCalled();

    series.current.resolve(line(1));
    await waitFor(() => expect(charts[0]!.update).toHaveBeenCalledTimes(1));

    expect(charts[0]!.update).toHaveBeenCalledWith({ series: line(1) }, true, true, true);
    expect(create).toHaveBeenCalledTimes(1);
  });

  test("series that are ready: the chart at once, no placeholder", () => {
    const { Chart, create, charts } = setup();

    render(() => <Chart series={line(1)} />);

    expect(create).toHaveBeenCalledTimes(1);
    expect(create.mock.calls[0]![1]).toStrictEqual({ series: line(1) });
    expect(charts[0]!.showLoading).not.toHaveBeenCalled();
  });

  test("a pending option other than series delays the chart", async () => {
    const { Chart, create, charts } = setup();
    const title = createSource<Highcharts.TitleOptions>();

    const { container } = render(() => <Chart title={title.value()} />);

    // The container is there; the chart is not.
    expect(container.querySelector(".solid-highcharts")).toBeInTheDocument();
    expect(create).not.toHaveBeenCalled();

    title.current.resolve({ text: "Sales" });
    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));

    // No `series` key for a prop that was never passed.
    expect(create.mock.calls[0]![1]).toStrictEqual({ title: { text: "Sales" } });
    expect(charts[0]!.showLoading).not.toHaveBeenCalled();
  });

  test("unmounting before the chart is created destroys nothing", () => {
    const { Chart, create } = setup();
    const title = createSource<Highcharts.TitleOptions>();

    const { unmount } = render(() => <Chart title={title.value()} />);
    unmount();

    expect(create).not.toHaveBeenCalled();
  });

  test("unmounting while the series load destroys the placeholder", () => {
    const { Chart, charts } = setup();
    const series = createSource<Series>();

    const { unmount } = render(() => <Chart series={series.value()} />);
    unmount();

    expect(charts).toHaveLength(1);
    expect(charts[0]!.destroy).toHaveBeenCalledTimes(1);
  });
});

describe("Loading boundaries", () => {
  test("pending chart options do not show the fallback of a Loading around the chart", () => {
    const { Chart, create } = setup();
    const series = createSource<Series>();
    const title = createSource<Highcharts.TitleOptions>();

    const { container, queryByText } = render(() => (
      <Loading fallback={<p>loading</p>}>
        <Chart class="with-series" series={series.value()} />
        <Chart class="with-title" title={title.value()} />
      </Loading>
    ));

    expect(queryByText("loading")).not.toBeInTheDocument();
    expect(container.querySelectorAll(".solid-highcharts")).toHaveLength(2);
    // Pending series: the placeholder. Pending title: nothing yet.
    expect(create).toHaveBeenCalledTimes(1);
    expect(create.mock.calls[0]![0]).toHaveClass("with-series");
  });

  test("a value read outside the chart shows the fallback until it loads", async () => {
    const { Chart, create, charts } = setup();
    const series = createSource<Series>();

    const { container, queryByText } = render(() => (
      <Loading fallback={<p>loading</p>}>
        <Show when={series.value()}>{(loaded) => <Chart series={loaded()} />}</Show>
      </Loading>
    ));

    expect(queryByText("loading")).toBeInTheDocument();
    expect(container.querySelector(".solid-highcharts")).not.toBeInTheDocument();
    expect(create).not.toHaveBeenCalled();

    series.current.resolve(line(1));
    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));

    expect(queryByText("loading")).not.toBeInTheDocument();
    // The chart, with its series: no placeholder.
    expect(create.mock.calls[0]![1]).toStrictEqual({ series: line(1) });
    expect(charts[0]!.showLoading).not.toHaveBeenCalled();
  });

  test("a chart under a boundary another component suspends is created when it resolves", async () => {
    const { Chart, create, charts } = setup();
    const label = createSource<string>();

    const { queryByText } = render(() => (
      <Loading fallback={<p>loading</p>}>
        <Chart series={line(1)} />
        <span>{label.value()}</span>
      </Loading>
    ));

    expect(queryByText("loading")).toBeInTheDocument();
    expect(create).not.toHaveBeenCalled();

    label.current.resolve("ready");
    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));

    // Highcharts measures its container, so it must be in the document by then.
    expect(charts[0]!.connected).toBe(true);
    expect(queryByText("ready")).toBeInTheDocument();
  });

  test("a pending class suspends the boundary: Solid renders it, not the chart", async () => {
    const { Chart, create } = setup();
    const className = createSource<string>();

    const { container, queryByText } = render(() => (
      <Loading fallback={<p>loading</p>}>
        <Chart class={className.value()} series={line(1)} />
      </Loading>
    ));

    expect(queryByText("loading")).toBeInTheDocument();
    expect(create).not.toHaveBeenCalled();

    className.current.resolve("loaded");
    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));

    expect(container.querySelector(".solid-highcharts")).toHaveClass("loaded");
  });
});

describe("Errored boundaries", () => {
  test("rejected series replace the placeholder with the fallback; reset brings the chart", async () => {
    const { Chart, create, charts } = setup();
    const series = createSource<Series>();
    const errored = createFallback();

    const { container, queryByText, findByText } = render(() => (
      <Errored fallback={errored.fallback}>
        <Chart series={series.value()} />
      </Errored>
    ));
    const chartContainer = container.querySelector(".solid-highcharts");
    expect(create).toHaveBeenCalledTimes(1);

    series.current.reject(new Error("failed to load"));
    expect(await findByText("failed to load")).toBeInTheDocument();

    // Out of the document, but not destroyed.
    expect(chartContainer).not.toBeInTheDocument();
    expect(charts[0]!.destroy).not.toHaveBeenCalled();

    // reset() asks the failed source again; the fallback stays until it answers.
    errored.reset();
    await waitFor(() => expect(series.count).toBe(2));
    expect(queryByText("failed to load")).toBeInTheDocument();

    series.current.resolve(line(3));
    await waitFor(() => expect(create).toHaveBeenCalledTimes(2));

    // The same container is back, with the chart in the placeholder's place.
    expect(queryByText("failed to load")).not.toBeInTheDocument();
    expect(container.querySelector(".solid-highcharts")).toBe(chartContainer);
    expect(charts[0]!.destroy).toHaveBeenCalledTimes(1);
    expect(create.mock.calls[1]![1]).toStrictEqual({ series: line(3) });
  });

  test("a rejected refetch replaces the chart with the fallback; reset brings the same chart back", async () => {
    const { Chart, create, charts } = setup();
    const series = createSource<Series>();
    const errored = createFallback();

    const { queryByText, findByText, unmount } = render(() => (
      <Errored fallback={errored.fallback}>
        <Chart series={series.value()} />
      </Errored>
    ));
    series.current.resolve(line(1));
    await waitFor(() => expect(create).toHaveBeenCalledTimes(2));
    const chart = charts[1]!;

    series.refetch();
    series.current.reject(new Error("refetch failed"));
    expect(await findByText("refetch failed")).toBeInTheDocument();
    expect(chart.destroy).not.toHaveBeenCalled();

    errored.reset();
    await waitFor(() => expect(series.count).toBe(3));
    series.current.resolve(line(2));
    await waitFor(() => expect(chart.update).toHaveBeenCalledTimes(1));

    expect(queryByText("refetch failed")).not.toBeInTheDocument();
    expect(chart.update).toHaveBeenCalledWith({ series: line(2) }, true, true, true);
    expect(create).toHaveBeenCalledTimes(2);

    // The chart goes with the component.
    unmount();
    expect(chart.destroy).toHaveBeenCalledTimes(1);
  });

  test("a rejected option other than series: the chart is created after reset", async () => {
    const { Chart, create } = setup();
    const title = createSource<Highcharts.TitleOptions>();
    const errored = createFallback();

    const { findByText } = render(() => (
      <Errored fallback={errored.fallback}>
        <Chart title={title.value()} series={line(1)} />
      </Errored>
    ));

    title.current.reject(new Error("no title"));
    expect(await findByText("no title")).toBeInTheDocument();
    expect(create).not.toHaveBeenCalled();

    errored.reset();
    await waitFor(() => expect(title.count).toBe(2));
    title.current.resolve({ text: "Sales" });
    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));

    expect(create.mock.calls[0]![1]).toStrictEqual({ title: { text: "Sales" }, series: line(1) });
  });

  test("unmounting while the fallback is shown destroys what was there", async () => {
    const { Chart, charts } = setup();
    const series = createSource<Series>();
    const errored = createFallback();

    const { findByText, unmount } = render(() => (
      <Errored fallback={errored.fallback}>
        <Chart series={series.value()} />
      </Errored>
    ));
    series.current.reject(new Error("failed to load"));
    expect(await findByText("failed to load")).toBeInTheDocument();

    unmount();

    expect(charts).toHaveLength(1);
    expect(charts[0]!.destroy).toHaveBeenCalledTimes(1);
  });

  test("an error Highcharts throws while creating the chart goes to the boundary", async () => {
    const { Chart, create } = setup();
    create.mockImplementationOnce(() => {
      throw new Error("Highcharts error #17");
    });
    const errored = createFallback();

    const { queryByText, findByText } = render(() => (
      <Errored fallback={errored.fallback}>
        <Chart series={line(1)} />
      </Errored>
    ));

    expect(await findByText("Highcharts error #17")).toBeInTheDocument();

    // reset() tries again.
    errored.reset();
    await waitFor(() => expect(create).toHaveBeenCalledTimes(2));
    expect(queryByText("Highcharts error #17")).not.toBeInTheDocument();
  });

  test("an error Highcharts throws while updating the chart goes to the boundary", async () => {
    const { Chart, charts } = setup();
    const [data, setData] = createSignal([1]);
    const errored = createFallback();

    const { findByText } = render(() => (
      <Errored fallback={errored.fallback}>
        <Chart series={line(...data())} />
      </Errored>
    ));
    charts[0]!.update.mockImplementationOnce(() => {
      throw new Error("update failed");
    });

    setData([2]);
    expect(await findByText("update failed")).toBeInTheDocument();
    expect(charts[0]!.destroy).not.toHaveBeenCalled();
  });
});
