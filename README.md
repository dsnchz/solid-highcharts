<p align="center">
  <img width="100%" src="https://assets.solidjs.com/banner?type=Ecosystem&background=tiles&project=solid-highcharts" alt="solid-highcharts">
</p>

# @dschz/solid-highcharts

[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![SolidJS](https://img.shields.io/badge/solid--js-2.0.0+-blue)](https://github.com/solidjs/solid)
[![Highcharts](https://img.shields.io/badge/highcharts-12.0.1+-orange)](https://github.com/highcharts/highcharts)
[![npm version](https://img.shields.io/npm/v/@dschz/solid-highcharts?color=blue)](https://www.npmjs.com/package/@dschz/solid-highcharts)
[![Bundle Size](https://img.shields.io/bundlephobia/minzip/@dschz/solid-highcharts)](https://bundlephobia.com/package/@dschz/solid-highcharts)
[![JSR](https://jsr.io/badges/@dschz/solid-highcharts/score)](https://jsr.io/@dschz/solid-highcharts)
[![CI](https://github.com/dsnchz/solid-highcharts/actions/workflows/ci.yaml/badge.svg)](https://github.com/dsnchz/solid-highcharts/actions/workflows/ci.yaml)
[![Discord](https://img.shields.io/badge/Discord-%235865F2.svg?logo=discord&logoColor=white)](https://discord.gg/yVBGJfTfQy)

> 📊 SolidJS wrapper for [Highcharts](https://www.highcharts.com/): Core, Stock, Maps and Gantt charts as reactive components.

**[Open the live playground →](https://dsnchz.github.io/solid-highcharts/)**

## ✨ Features

- ✅ Fully reactive SolidJS 2.0 wrapper around Highcharts: every option is a prop, and a change updates the chart in place
- 🏗️ All Highcharts variants: Core, Stock, Maps and Gantt
- ⏳ Async-ready: pass pending async data straight in. The chart's frame shows under Highcharts' loading label until the data lands, and the chart keeps its series during a refetch
- 🚧 Works with `<Loading>` and `<Errored>`: a failed load goes to your error boundary, and a retry brings the same chart back
- 🖥️ Server-rendering ready: renders on the server; the chart draws in the browser
- 💻 TypeScript support out of the box, typed on Highcharts' own `Options`
- 🧹 Automatic cleanup: the chart is destroyed with the component
- 🎨 Full access to Highcharts' options, modules and theming

## ⚖️ Licensing

**Important**: This wrapper library (`@dschz/solid-highcharts`) is MIT licensed, but **Highcharts itself is a commercial product** that requires a license for most use cases.

### Highcharts Licensing

- 🏢 **Commercial Use**: Requires a [Highcharts license](https://shop.highcharts.com/) for commercial projects
- 🎓 **Non-Commercial**: Free for personal projects, school websites, and non-profit organizations
- 🧪 **Evaluation**: Free for testing and evaluation purposes

### License Requirements by Use Case

| Use Case                         | Highcharts License Required |
| -------------------------------- | --------------------------- |
| Personal/hobby projects          | ❌ **Free**                 |
| Educational/school websites      | ❌ **Free**                 |
| Non-profit organizations         | ❌ **Free**                 |
| Commercial websites/applications | ✅ **License Required**     |
| SaaS products                    | ✅ **License Required**     |
| Products for sale                | ✅ **License Required**     |

📋 **Before using Highcharts in your project**, please review the [official Highcharts license terms](https://www.highcharts.com/products/highcharts/#non-commercial) to determine if you need to purchase a license.

This wrapper library simply provides SolidJS integration - all Highcharts licensing terms apply to your usage of the underlying Highcharts library.

## 📦 Installation

```bash
npm install solid-js @solidjs/web highcharts @dschz/solid-highcharts
pnpm install solid-js @solidjs/web highcharts @dschz/solid-highcharts
yarn add solid-js @solidjs/web highcharts @dschz/solid-highcharts
bun install solid-js @solidjs/web highcharts @dschz/solid-highcharts
```

Requires Solid 2.0 (`solid-js` and `@solidjs/web` `^2.0.0`) and `highcharts >=12.0.1` (12 and 13 are both tested in CI), with `"jsx": "preserve"` and `"jsxImportSource": "@solidjs/web"` in your tsconfig. On Solid 1.x, use `@dschz/solid-highcharts@^0.2` (see [Migrating from 0.2.x to 1.0](#-migrating-from-02x-to-10)).

Highcharts 12.0.0 is not supported: its npm package was published without `highcharts.js` and its type declarations.

The [JSR package](https://jsr.io/@dschz/solid-highcharts) (`npx jsr add @dschz/solid-highcharts`, `deno add jsr:@dschz/solid-highcharts`) is the same compiled browser build with the same API and types. JSR has no export conditions, so it lacks the `solid` condition that server rendering compiles from: for SSR, install from npm. JSR takes one caret range per dependency, so the JSR package depends on Highcharts 13 (`npm:highcharts@^13.0.0`): with Highcharts 12, install from npm. JSR versions up to 0.2.0 published uncompiled TSX source.

## 🚀 Quick Start

Create a component from a Highcharts module, once, at module level. Every Highcharts option is then a prop:

```tsx
import Highcharts from "highcharts/esm/highcharts";
import { createSignal } from "solid-js";
import { createChart } from "@dschz/solid-highcharts";

const Chart = createChart(Highcharts);

const SalesChart = () => {
  const [sales, setSales] = createSignal([29.9, 71.5, 106.4, 129.2]);

  return (
    <>
      <Chart
        style={{ height: "400px" }}
        title={{ text: "Monthly Sales" }}
        xAxis={{ categories: ["Jan", "Feb", "Mar", "Apr"] }}
        series={[{ type: "column", name: "Sales", data: sales() }]}
        onCreateChart={(chart) => console.log("Chart created:", chart)}
      />
      <button onClick={() => setSales((values) => values.map((value) => value * 1.1))}>
        Grow 10%
      </button>
    </>
  );
};
```

The chart is created once the component is mounted. Clicking the button updates it in place with [`chart.update`](https://api.highcharts.com/class-reference/Highcharts.Chart#update); unmounting the component destroys it.

### One factory per Highcharts variant

Each factory takes the Highcharts module it belongs to and returns a component. All four components accept the same props.

| Factory            | Highcharts module (12.2+)         | UMD module                    | For                                           |
| ------------------ | --------------------------------- | ----------------------------- | --------------------------------------------- |
| `createChart`      | `highcharts/esm/highcharts`       | `highcharts`                  | Standard charts: line, column, area, pie, ... |
| `createStockChart` | `highcharts/esm/highstock`        | `highcharts/highstock`        | Financial and time-series charts              |
| `createMapChart`   | `highcharts/esm/highmaps`         | `highcharts/highmaps`         | Maps                                          |
| `createGanttChart` | `highcharts/esm/highcharts-gantt` | `highcharts/highcharts-gantt` | Gantt charts                                  |

```tsx
import Highcharts from "highcharts/esm/highstock";
import { createStockChart } from "@dschz/solid-highcharts";

const StockChart = createStockChart(Highcharts);

<StockChart
  rangeSelector={{ selected: 1 }}
  series={[{ type: "candlestick", name: "AAPL", data: ohlc() }]}
/>;
```

A factory given the wrong module throws when it is called: `[solid-highcharts] Constructor "stockChart" not found on Highcharts module.`

### Importing Highcharts

All of Highcharts ships in the single `highcharts` package, under different import paths.

**Highcharts 12.2 and later**: use the ESM paths (`highcharts/esm/...`), which Highcharts recommends for compatibility and tree-shaking. See its [version 12 notes](https://www.highcharts.com/docs/getting-started/version-12).

```tsx
import Highcharts from "highcharts/esm/highcharts";
// Modules register themselves with the Highcharts imported before them
import "highcharts/esm/modules/accessibility";
import "highcharts/esm/modules/exporting";
import "highcharts/esm/modules/export-data";

import { createChart } from "@dschz/solid-highcharts";

const Chart = createChart(Highcharts);
```

**Highcharts 12.0.1 through 12.1.x**: the ESM paths do not exist yet. Use the UMD paths, which work on every supported version:

```tsx
import Highcharts from "highcharts";
import "highcharts/modules/accessibility";
import "highcharts/modules/exporting";
import "highcharts/modules/export-data";
```

**⚠️ Import order matters.** A module (`accessibility`, `exporting`, `boost`, ...) must be imported **after** the Highcharts module it extends. Import sorters (`simple-import-sort`, Prettier plugins) will reorder these lines and break the chart, so disable the rule for them:

```tsx
// eslint-disable-next-line simple-import-sort/imports
import Highcharts from "highcharts/esm/highcharts";
import "highcharts/esm/modules/accessibility";
```

## ⚡ Reactivity

Props are tracked one by one. When any Highcharts option changes, the chart is updated in place; it is never created a second time.

| Change                                                  | What happens                                                                                              |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Any Highcharts option (`series`, `title`, `xAxis`, ...) | `chart.update(options, true, true, animation)` with all current options                                   |
| `animation`                                             | How that update animates (default `true`). Changing it alone also runs an update with the current options |
| `class`, `style`                                        | The container element only; the chart is not touched                                                      |
| `ref`, `onCreateChart`                                  | Read once, when the chart is created                                                                      |
| Unmounting the component                                | `chart.destroy()`                                                                                         |

- Updates are one to one (`chart.update`'s `oneToOne` argument): series, axes and annotations are matched against the new arrays, so an item you leave out is removed from the chart.
- Highcharts merges an update into the chart's current options. A prop that becomes `undefined` is left out of the update, so that option stays as it was; pass the value you want instead (`yAxis={{ visible: false }}`).
- Highcharts settles some things only when it creates a chart: a `bar` series inverts it, `gauge` and polar series shape it. Series of such a type that arrive by update, on a chart created without them, do not: set [`chart.type`](https://api.highcharts.com/highcharts/chart.type) or [`chart.inverted`](https://api.highcharts.com/highcharts/chart.inverted) from the start. (Async series are not an update: see [Async Data](#-async-data).)
- Writes made in the same tick are applied together, as one `chart.update` (Solid 2.0 batches writes until the next microtask).
- Signals read in `onCreateChart` or in a Highcharts event handler (`chart.events.load`, ...) are read once, without tracking.

### Stores

A store passed as an option is read by Highcharts outside of Solid's tracking, so writes inside the store do not reach the chart on their own. Read it with `deep`, which tracks every nested value and returns plain data:

```tsx
import { createStore, deep } from "solid-js";

const [state, setState] = createStore<{ series: Highcharts.SeriesOptionsType[] }>({
  series: [{ type: "line", data: [1, 2, 3] }],
});

<Chart series={deep(state.series)} />;
```

## ⏳ Async Data

Pass async values straight in. The chart's frame shows at once, and the chart is created when its series land:

```tsx
import { createMemo, Errored } from "solid-js";

const series = createMemo(() => fetchSeries(symbol())); // returns a Promise

<Errored fallback={(error, reset) => <button onClick={reset}>Retry ({String(error())})</button>}>
  <Chart style={{ height: "400px" }} title={{ text: symbol() }} series={series()} />
</Errored>;
```

- **First load.** While the series load, the container shows a placeholder: the chart's own frame (title, legend, your other options) under Highcharts' loading label. The label's text is the [`lang.loading`](https://api.highcharts.com/highcharts/lang.loading) option and its look the [`loading`](https://api.highcharts.com/highcharts/loading) option. When the series land, the chart is created with all of its options, exactly as if they had been there from the start, and replaces the placeholder. `onCreateChart` and the chart's events (`chart.events.load`, ...) belong to the chart: the placeholder triggers none of them.
- **Refetch.** The chart keeps its series until the new ones land, without the label. For an indicator of your own, `isPending(() => series())` is true while a refetch is on the way. Read it under a `<Loading>`: before the first value it suspends, like any read of the value outside the chart.
- **Anything inside `series` counts.** With `series={[{ type: "line", data: points() }]}`, pending `points()` are pending series.
- **The first value decides.** The placeholder is for series that have never had a value. A `series` prop that starts out without one (`series={enabled() ? series() : undefined}`) creates the chart, and an async source attached later is a refetch: the chart stays as it is until the series land.
- **Other options.** A pending option other than `series` (`title`, `xAxis`, `chart`, ...) delays creating the chart until it has a value: Highcharts reads several of them only when a chart is created. Until then the container is rendered empty, so give it a height.

### Where a `<Loading>` boundary goes

The chart has no children, so there is no boundary to place inside it: the chart shows its own loading state. Whether a `<Loading>` around the chart shows its fallback depends on where the async value is read.

| You write                                                                                                            | While the first value loads                                                                                              |
| -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `<Chart series={series()} />`, with or without a `<Loading>` around it                                               | The placeholder: the chart's frame under Highcharts' loading label. A surrounding `<Loading>` does not show its fallback |
| `<Loading fallback={<Spinner />}>`<br>`<Show when={series()}>{(s) => <Chart series={s()} />}</Show>`<br>`</Loading>` | The fallback. The chart is created when the value lands, with no placeholder                                             |

- The chart reads its options in an effect, and effects never suspend a boundary. `class` and `style` are the exception: Solid renders them, so a pending value there does suspend.
- After the first load a boundary does not show its fallback again, so both forms keep the chart on screen during a refetch.
- A chart under a boundary that something else suspends is created when the boundary resolves, in a container that is in the document.

### Errors and `<Errored>`

- A rejected async option, on first load or on a refetch, goes to the nearest `<Errored>`, whose fallback replaces the chart.
- So does an error Highcharts throws while creating or updating the chart, such as [error #17](https://www.highcharts.com/errors/17/) for a series type whose module is not imported.
- A chart that had loaded is not destroyed while the fallback is shown. `reset()` asks the failed source again, and when it answers the same chart is back, updated. The chart is destroyed when the component unmounts.
- A chart Highcharts failed to create is cleaned out of Highcharts' registry, so retries do not pile up.
- With no `<Errored>` above the chart, Solid halts the app (`REACTIVITY_HALTED`), as it does for any unhandled error. Wrap charts that take async options in one.

## 🖥️ Server-Side Rendering

The components render on the server and hydrate. Highcharts draws into the DOM, so the chart itself is created in the browser: the server renders its container (`<div class="solid-highcharts">`, with your `class` and `style`), and after hydration the chart is created inside that same element. Give the container a height so the page does not shift when the chart appears.

- `@solidjs/vite-plugin` resolves the package's `solid` export condition and compiles the library for the server and the browser.
- Chart options are read on the server too, where Solid runs every effect's computation. The options themselves are not serialized, so functions in them (formatters, event handlers) are fine.
- Async series: a streamed render waits for them and sends their values to the browser with the page, as it does for any async value. `renderToString` does not wait: it renders the container, and the browser shows the placeholder until the series land.
- `ref` and `onCreateChart` run in the browser only.
- Highcharts itself can be imported on the server. Before Highcharts 12.2, `Highcharts.setOptions` needs the DOM, so on those versions call it in the browser only.

Without the `solid` condition (other server setups, or the JSR package), the prebuilt build is browser-only and must not be imported on the server. Put the chart in a module of your own and load it with `clientOnly`:

```tsx
// SalesChart.tsx
import Highcharts from "highcharts/esm/highcharts";
import { createChart } from "@dschz/solid-highcharts";

export default createChart(Highcharts);
```

```tsx
import { clientOnly } from "@solidjs/web";

const SalesChart = clientOnly(() => import("./SalesChart"));

<SalesChart
  fallback={<div style={{ height: "400px" }} />}
  style={{ height: "400px" }}
  series={series()}
/>;
```

## 🔧 API Reference

### Factories

```tsx
import {
  createChart,
  createStockChart,
  createMapChart,
  createGanttChart,
} from "@dschz/solid-highcharts";
import type { HighchartsComponent, HighchartsComponentProps } from "@dschz/solid-highcharts";
```

Each factory has the signature `(HighchartsModule) => HighchartsComponent`. See [One factory per Highcharts variant](#one-factory-per-highcharts-variant).

### Component props

Every component accepts all of [`Highcharts.Options`](https://api.highcharts.com/highcharts/) as props, plus:

| Prop            | Type                                         | Description                                                                                                                      |
| --------------- | -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `animation`     | `boolean \| Partial<AnimationOptionsObject>` | How updates animate; passed to `chart.update`. Default `true` (an explicit `undefined` means `true` too)                         |
| `class`         | `string`                                     | Classes for the container, added after `solid-highcharts`                                                                        |
| `style`         | `JSX.CSSProperties`                          | Styles for the container                                                                                                         |
| `ref`           | `JSX.Ref<HTMLDivElement>`                    | The container: a variable, a callback, or an array of them. Called once it is mounted, before the chart is created in it         |
| `onCreateChart` | `Highcharts.ChartCallbackFunction`           | Receives the chart instance. Passed to the Highcharts constructor as its callback. With async series, runs once they have landed |

```tsx
let container!: HTMLDivElement;
let chart: Highcharts.Chart | undefined;

<Chart
  ref={container}
  class="my-chart"
  style={{ height: "400px", border: "1px solid #ccc" }}
  animation={{ duration: 250 }}
  onCreateChart={(created) => (chart = created)}
  series={[{ type: "line", data: [1, 2, 3] }]}
/>;

// The instance is the escape hatch for everything Highcharts can do
<button onClick={() => chart?.exportChart({ type: "image/png" })}>Export</button>;
```

## 📏 Sizing

The library gives the container no size of its own. Highcharts sizes the chart to its container: the container's width, and its height or 400px when the container has none (see [`chart.height`](https://api.highcharts.com/highcharts/chart.height)). Set the size on the container with `class` or `style`:

```tsx
<Chart style={{ height: "500px" }} series={series()} />
<Chart class="w-full h-96" series={series()} />
```

## 🎨 Styling and Theming

### CSS Styling

All charts have a default `solid-highcharts` class that you can use for global styling:

```css
/* Global chart styles */
.solid-highcharts {
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  background: #ffffff;
}

/* Dark mode support */
.dark .solid-highcharts {
  background: #1a1a1a;
  border-color: #333;
}

/* Custom chart class */
.my-chart {
  background: #f5f5f5;
  padding: 16px;
}

/* Responsive behavior */
.chart-responsive {
  width: 100%;
  height: 400px;
  min-height: 300px;
}

@media (max-width: 768px) {
  .chart-responsive {
    height: 300px;
  }
}
```

You can combine the base class with your custom classes:

```tsx
<Chart
  class="my-chart chart-responsive"
  title={{ text: "Styled Chart" }}
  series={[{ type: "line", data: [1, 2, 3] }]}
/>
```

### Highcharts Theming

```tsx
import Highcharts from "highcharts/esm/highcharts";
import { createChart } from "@dschz/solid-highcharts";

// Apply global theme
Highcharts.setOptions({
  colors: ["#058DC7", "#50B432", "#ED561B", "#DDDF00"],
  chart: {
    backgroundColor: "#f9f9f9",
    style: {
      fontFamily: "Inter, sans-serif",
    },
  },
  title: {
    style: {
      color: "#333",
      fontSize: "18px",
    },
  },
});

const Chart = createChart(Highcharts);
```

### Light and dark mode (Highcharts 13)

Highcharts 13 follows the system color scheme by default: on a device in dark mode, charts render dark, whatever your page looks like. Pin the scheme with the [`palette`](https://api.highcharts.com/highcharts/palette) option when your page has one look:

```tsx
<Chart palette={{ colorScheme: "light" }} series={series()} />
```

### Framework Integration

The base class works well with CSS frameworks:

```css
/* Tailwind-like utilities */
.solid-highcharts {
  @apply rounded-lg shadow-md bg-white dark:bg-gray-800;
}

/* CSS Modules */
.chart {
  composes: solid-highcharts;
  /* Additional styles */
}
```

## 📈 Performance Tips

### 1. Use Chart Boost for Large Datasets

```tsx
import Highcharts from "highcharts/esm/highcharts";
import "highcharts/esm/modules/boost";

<Chart
  boost={{
    useGPUTranslations: true,
    seriesThreshold: 50,
  }}
  series={[
    {
      type: "line",
      data: largeDataset, // 1000+ points
      boostThreshold: 100,
    },
  ]}
/>;
```

### 2. Memoize Derived Options

An update sends every option to the chart, so every prop expression is evaluated again when any one of them changes. Keep expensive derivations in a memo, which only re-runs for its own signals:

```tsx
// Rebuilt whenever any option changes, the title included
<Chart title={{ text: title() }} series={buildSeries(rows())} />;

// Rebuilt only when rows() changes
const series = createMemo(() => buildSeries(rows()));
<Chart title={{ text: title() }} series={series()} />;
```

## 🔄 Migrating from 0.2.x to 1.0

1.0 is the Solid 2.0 release; 0.2.x is the last Solid 1 release. The four factories, their props and their callbacks are unchanged.

**Requirements**

- `solid-js` and `@solidjs/web` `^2.0.0` are peer dependencies (was `solid-js >=1.6.0`): `npm install solid-js@^2 @solidjs/web@^2`.
- tsconfig: `"jsxImportSource": "@solidjs/web"`.
- `highcharts >=12.0.1` (was `>=12.0.0`, a version that cannot be imported).
- Staying on Solid 1? Keep `@dschz/solid-highcharts@^0.2`.

**Behavior changes**

- Stores: 0.2 updated the chart on writes inside a store passed as an option. 1.0 tracks props only; read the store with `deep` (see [Stores](#stores)).
- The chart is no longer updated right after it is created. 0.2 called `chart.update` once at mount with the options the chart had just been created with.
- Highcharts receives a plain object of options (0.2 passed Solid's props proxy).
- Prop changes reach the chart on the next microtask, as all writes do in Solid 2.0. In tests, call `flush()` after setting a signal before asserting on the chart.

**Types**

- `ref` is typed `JSX.Ref<HTMLDivElement>` (was a callback only): `ref={el}` with a variable and arrays of refs now type-check. Callbacks work as before.
- `JSX` types come from `@solidjs/web` (was `solid-js`).

**New in 1.0**

- Async data: any option accepts a pending async value. With pending `series` the chart's frame shows under Highcharts' loading label until they land, and a refetch keeps the chart (see [Async Data](#-async-data)).
- `<Errored>` support: a rejected async option, or an error Highcharts throws, goes to the nearest boundary, and `reset()` brings the same chart back.
- The package ships a `solid` export condition (the JSX-preserved source), so bundlers with Solid's compiler (`@solidjs/vite-plugin`) compile the library for your target, and it renders on the server (see [Server-Side Rendering](#️-server-side-rendering)).
- Highcharts 13 is supported and tested alongside Highcharts 12.

## 🎮 Live Demo

The **[live playground](https://dsnchz.github.io/solid-highcharts/)** has a page for each Highcharts variant, with working examples of reactive updates and async data. It's deployed from `main`, so it shows the latest code.

- **Basic Charts**: switching chart types and animating data through signals
- **Stock Charts**: async data passed straight to the chart, with Highcharts' loading label on the first load and a refresh that keeps the chart
- **Map Charts**: map data loaded on demand
- **Gantt Charts**: switching between projects

### Running the Playground Locally

```bash
git clone https://github.com/dsnchz/solid-highcharts.git
cd solid-highcharts

# Install dependencies
bun install

# Start the playground at http://localhost:3000
bun start

# Run the tests
bun run test

# Build the library
bun run build
```

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

Also check out the [Discord](https://discord.gg/yVBGJfTfQy) community.

## 📄 License

MIT © [Daniel Sanchez](https://github.com/dsnchz)
