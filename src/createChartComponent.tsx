import { tryCatch } from "@dschz/try-catch";
import { isServer, type JSX } from "@solidjs/web";
import type { AnimationOptionsObject, Chart, ChartCallbackFunction, Options } from "highcharts";
import { type Accessor, createEffect, createMemo, omit, onCleanup, untrack } from "solid-js";

import type { HighchartsModule } from "./types";

const baseClass = "solid-highcharts";

/** What `series` reads as while its async source has never produced a value. */
const PENDING: unique symbol = Symbol("pending");

/**
 * Supported Highcharts constructor types.
 * Each constructor type corresponds to a different chart variant.
 */
export type HighchartsConstructor = "chart" | "stockChart" | "mapChart" | "ganttChart";

type HighchartOptions = Options & {
  /**
   * Whether to animate the chart updates.
   * If true, the chart will animate the updates.
   * If false, the chart will not animate the updates.
   * If an object, it will be passed to the Highcharts.Animation constructor.
   */
  readonly animation?: boolean | Partial<AnimationOptionsObject>;
};

/**
 * Props for Highcharts chart components.
 * Extends Highcharts.Options with additional SolidJS-specific properties.
 *
 * @example
 * ```tsx
 * const chartProps: HighchartsComponentProps = {
 *   title: { text: 'My Chart' },
 *   series: [{ type: 'line', data: [1, 2, 3] }],
 *   onCreateChart: (chart) => console.log('Chart created:', chart),
 *   class: 'my-chart-container'
 * };
 * ```
 */
export type HighchartsComponentProps = HighchartOptions & {
  /** CSS class name to apply to the chart container. */
  readonly class?: string;

  /** CSS styles to apply to the chart container. */
  readonly style?: JSX.CSSProperties;

  /**
   * Ref to the chart container div element: a variable, a callback, or an array of them.
   * Called with the mounted HTMLDivElement, before the chart is created inside it.
   */
  readonly ref?: JSX.Ref<HTMLDivElement>;
  /**
   * Callback function called when the chart is successfully created.
   * Receives the Highcharts chart instance as a parameter.
   */
  readonly onCreateChart?: ChartCallbackFunction;
};

/**
 * The `series` prop, reading as {@link PENDING} while its async source has never produced a value
 * instead of holding whatever reads it, so there is something to show while the series first
 * load (the placeholder). Once loaded, a refetch keeps the previous series until the new land.
 *
 * Client-only, and `transparent` (outside the hydration id scheme, which the server's ids must
 * match): a hydrated memo adopts its server value a tick late, so with series the server sent
 * along the placeholder would show first. Computed live, it reads them at once. The server has
 * no first-load window anyway: it waits for the series, as it does for every async value.
 */
const createSeries = (
  read: Accessor<Options["series"]>,
): Accessor<Options["series"] | typeof PENDING> => {
  if (isServer) return read;

  const series = createMemo<Options["series"] | typeof PENDING>(read, {
    loadingValue: PENDING,
    transparent: true,
  });
  return series;
};

/**
 * Hands `el` to a component's `ref` prop. Solid compiles a variable ref (`ref={el}`) to a
 * callback, so at runtime a ref is a callback or a (possibly nested) array of them.
 */
const applyRef = <T,>(ref: JSX.Ref<T>, el: T) => {
  if (Array.isArray(ref)) {
    for (const entry of ref) applyRef(entry, el);
  } else if (typeof ref === "function") {
    (ref as (el: T) => void)(el);
  }
};

/**
 * The Highcharts component.
 *
 * @param props - The props for the chart component.
 * @returns A JSX element that renders the chart.
 */
export type HighchartsComponent = (props: HighchartsComponentProps) => JSX.Element;

/**
 * Creates a SolidJS component for rendering Highcharts charts.
 *
 * This is the core factory function that creates chart components with proper
 * SolidJS integration, including reactive updates and cleanup.
 *
 * @param HighchartsModule - The Highcharts module to use (core, stock, maps, or gantt)
 * @param constructor - The chart constructor type to use (defaults to "chart")
 * @returns A SolidJS component function that renders Highcharts charts
 *
 * @throws {Error} When the specified constructor is not found on the Highcharts module
 *
 * @example
 * ```tsx
 * import Highcharts from 'highcharts';
 * import { createChartComponent } from '@dschz/solid-highcharts';
 *
 * const Chart = createChartComponent(Highcharts, 'chart');
 *
 * function App() {
 *   return (
 *     <Chart
 *       title={{ text: 'My Chart' }}
 *       series={[{ type: 'line', data: [1, 2, 3] }]}
 *       onCreateChart={(chart) => console.log('Chart ready!', chart)}
 *     />
 *   );
 * }
 * ```
 *
 * @example
 * Using with Highcharts Stock:
 * ```tsx
 * import Highcharts from 'highcharts/highstock';
 *
 * const StockChart = createChartComponent(Highcharts, 'stockChart');
 *
 * function StockApp() {
 *   return (
 *     <StockChart
 *       title={{ text: 'Stock Price' }}
 *       series={[{ type: 'candlestick', data: stockData }]}
 *     />
 *   );
 * }
 * ```
 */
export const createChartComponent = (
  HighchartsModule: HighchartsModule,
  constructor: HighchartsConstructor = "chart",
): HighchartsComponent => {
  if (typeof HighchartsModule[constructor] !== "function") {
    throw new Error(
      `[solid-highcharts] Constructor "${constructor}" not found on Highcharts module. ` +
        `Did you import the correct variant (e.g., highstock, highmaps)?`,
    );
  }

  return (props: HighchartsComponentProps) => {
    let container!: HTMLDivElement;
    let refApplied = false;
    let chart: Chart | undefined;
    // Whether `chart` is the stand-in shown while the series first load, not the chart itself.
    let placeholder = false;

    // Everything that is not the component's own prop is a Highcharts option. `series` is read
    // apart from the rest: it is the one option whose first load does not hold everything up.
    const options = omit(props, "style", "class", "ref", "animation", "onCreateChart", "series");

    const series = createSeries(() => props.series);

    const create = (chartOptions: Options, callback?: ChartCallbackFunction): Chart => {
      const registered = HighchartsModule.charts.length;
      const [error, created] = tryCatch(() =>
        HighchartsModule[constructor](container, chartOptions, callback),
      );
      if (!error) return created;

      // Highcharts registers a chart before it renders it, so one that failed halfway is still in
      // its registry, holding on to the container. Nothing else could destroy it.
      for (const orphan of HighchartsModule.charts.slice(registered)) {
        tryCatch(() => orphan?.destroy());
      }
      throw error;
    };

    // The first run creates the chart and later runs update it. Effects run once the container
    // is connected (Highcharts measures it) and wait for async options, which `onSettled` does not.
    createEffect(
      () => {
        const next: Record<string, unknown> = {};
        // Reading an option tracks it; a pending one holds the effect. An option without a value
        // is left out, so the chart keeps what it has: handed an explicit `undefined`, Highcharts
        // throws for some options (`navigator`, for one).
        for (const [key, value] of Object.entries(options)) {
          if (value !== undefined) next[key] = value;
        }
        const current = series();
        const loading = current === PENDING;
        if (!loading && current !== undefined) next["series"] = current;
        return { options: next as Options, loading, animation: props.animation ?? true };
      },
      {
        // Untracked: Highcharts runs user callbacks (`onCreateChart`, chart event handlers) inside
        // these calls, and a signal read in one is a one-time read, not a missed dependency.
        effect: (next) =>
          untrack(() => {
            if (chart && !placeholder) {
              chart.update(next.options, true, true, next.animation);
              return;
            }

            if (!refApplied) {
              refApplied = true;
              applyRef(props.ref, container);
            }
            // The placeholder is replaced, never updated into the chart: Highcharts settles some
            // things from a chart's series only when it creates the chart (bar series invert it).
            chart?.destroy();
            chart = undefined;

            if (next.loading) {
              // The chart's own frame under Highcharts' loading label. It is not the chart, so
              // neither `onCreateChart` nor the chart's events get to see it.
              chart = create({
                ...next.options,
                chart: { ...next.options.chart, events: undefined },
              });
              chart.showLoading();
            } else {
              chart = create(next.options, props.onCreateChart);
            }
            placeholder = next.loading;
          }),
        // A rejected async option goes to the nearest <Errored> instead of being logged and skipped.
        error: (error) => {
          throw error;
        },
      },
    );

    onCleanup(() => chart?.destroy());

    return (
      <div ref={(el) => (container = el)} class={[baseClass, props.class]} style={props.style} />
    );
  };
};
