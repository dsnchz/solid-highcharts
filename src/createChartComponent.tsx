import type { JSX } from "@solidjs/web";
import type { AnimationOptionsObject, Chart, ChartCallbackFunction, Options } from "highcharts";
import { createEffect, createMemo, omit, onCleanup, untrack } from "solid-js";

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
    let chart: Chart | undefined;
    // Whether Highcharts' loading label is up on this component's account.
    let loadingShown = false;

    // Everything that is not the component's own prop is a Highcharts option. `series` is read
    // apart from the rest: it is the one option a chart is created without.
    const options = omit(props, "style", "class", "ref", "animation", "onCreateChart", "series");

    // Series that have never loaded read as PENDING instead of holding the effect below, so the
    // chart is created at once and its series are added when they land. Once loaded, a refetch
    // keeps the previous series until the new ones land. (The server has no first-load window:
    // it waits for them, as it does for every async value.)
    const series = createMemo<Options["series"] | typeof PENDING>(() => props.series, {
      loadingValue: PENDING,
    });

    // The first run creates the chart and later runs update it. Effects run once the container
    // is connected (Highcharts measures it) and wait for async options, which `onSettled` does not.
    createEffect(
      () => {
        // Spreading reads (and so tracks) every other option prop; a pending one holds the effect.
        const next: Options = { ...options };
        const current = series();
        const loading = current === PENDING;
        if (!loading && current !== undefined) next.series = current;
        return { options: next, loading, animation: props.animation ?? true };
      },
      {
        // Untracked: Highcharts runs user callbacks (`onCreateChart`, chart event handlers) inside
        // these calls, and a signal read in one is a one-time read, not a missed dependency.
        effect: (next) =>
          untrack(() => {
            if (chart) {
              chart.update(next.options, true, true, next.animation);
            } else {
              applyRef(props.ref, container);
              chart = HighchartsModule[constructor](container, next.options, props.onCreateChart);
            }

            // Highcharts' own loading label stands in for the series until they first land.
            if (next.loading !== loadingShown) {
              loadingShown = next.loading;
              if (next.loading) chart.showLoading();
              else chart.hideLoading();
            }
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
