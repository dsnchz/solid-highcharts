<p align="center">
  <img width="100%" src="https://assets.solidjs.com/banner?type=Ecosystem&background=tiles&project=solid-highcharts" alt="solid-highcharts">
</p>

# @dschz/solid-highcharts

[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![SolidJS](https://img.shields.io/badge/solid--js-2.0.0+-blue?style=flat-square)](https://github.com/solidjs/solid)
[![Highcharts](https://img.shields.io/badge/highcharts-12.0.1+-orange?style=flat-square)](https://github.com/highcharts/highcharts)
[![npm version](https://img.shields.io/npm/v/@dschz/solid-highcharts?color=blue)](https://www.npmjs.com/package/@dschz/solid-highcharts)
[![Bundle Size](https://img.shields.io/bundlephobia/minzip/@dschz/solid-highcharts)](https://bundlephobia.com/package/@dschz/solid-highcharts)
[![JSR](https://jsr.io/badges/@dschz/solid-highcharts/score)](https://jsr.io/@dschz/solid-highcharts)
[![CI](https://github.com/dsnchz/solid-highcharts/actions/workflows/ci.yaml/badge.svg)](https://github.com/dsnchz/solid-highcharts/actions/workflows/ci.yaml)
[![Discord](https://img.shields.io/badge/Discord-%235865F2.svg?logo=discord&logoColor=white)](https://discord.gg/yVBGJfTfQy)

A comprehensive SolidJS wrapper for [Highcharts](https://www.highcharts.com/) that provides type-safe, reactive chart components with proper lifecycle management.

## ✨ Features

- 🎯 **Type-Safe**: Full TypeScript support with proper type inference
- ⚡ **Reactive**: Seamless integration with SolidJS reactivity system
- 🏗️ **Modular**: Support for all Highcharts variants (Core, Stock, Maps, Gantt)
- 🧹 **Clean**: Automatic cleanup and memory management
- 📱 **Responsive**: Built-in responsive chart behavior
- 🎨 **Customizable**: Full access to Highcharts configuration options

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
# Using npm
npm install solid-js @solidjs/web highcharts @dschz/solid-highcharts

# Using yarn
yarn install solid-js @solidjs/web highcharts @dschz/solid-highcharts

# Using pnpm
pnpm install solid-js @solidjs/web highcharts @dschz/solid-highcharts

# Using bun
bun install solid-js @solidjs/web highcharts @dschz/solid-highcharts
```

> These are **peer dependencies**, so they must be installed manually:
>
> - `solid-js` (^2.0.0)
> - `@solidjs/web` (^2.0.0)
> - `highcharts` (>=12.0.1; the 12.0.0 npm package is missing `highcharts.js` and its types)
>
> On Solid 1.x, use the 0.2.x line: `@dschz/solid-highcharts@^0.2.0`.

### Highcharts Module Usage

All Highcharts functionality is available from the single `highcharts` package via different import paths.

**⚠️ Important: Import order matters!** Highcharts modules must be imported after the core module.

**📦 Highcharts v12.2+**: Highcharts 12.2.0 added the `highcharts/esm/...` import paths, which are recommended for better compatibility and tree-shaking. The examples below use them. On 12.0.1 through 12.1.x these paths do not exist; use the UMD imports further down.

```tsx
// Core Highcharts (standard charts) - ESM import
import Highcharts from "highcharts/esm/highcharts";

// Stock Charts (financial/time-series data) - ESM import
import HighchartsStock from "highcharts/esm/highstock";

// Maps (geographical data) - ESM import
import HighchartsMaps from "highcharts/esm/highmaps";

// Gantt Charts (project timelines) - ESM import
import HighchartsGantt from "highcharts/esm/highcharts-gantt";

// Additional modules (optional) -- ORDER MATTERS! MUST BE IMPORTED AFTER Highcharts IMPORT!
import "highcharts/esm/modules/accessibility";
import "highcharts/esm/modules/exporting";
import "highcharts/esm/modules/export-data";
```

See this [post](https://www.highcharts.com/docs/getting-started/version-12) for more details.

**UMD imports** work on every supported version and are the only option before 12.2.0; from 12.2.0 on, ESM is recommended:

```tsx
// UMD imports (required before 12.2.0)
import Highcharts from "highcharts";
import HighchartsStock from "highcharts/highstock";
import HighchartsMaps from "highcharts/highmaps";
import HighchartsGantt from "highcharts/highcharts-gantt";

// Additional modules (optional) -- ORDER MATTERS! MUST BE IMPORTED AFTER Highcharts IMPORT!
import "highcharts/modules/accessibility";
import "highcharts/modules/exporting";
import "highcharts/modules/export-data";
```

### API Quick Start

This library exposes four factory functions that create the Highcharts components to use in your Solid application.

#### Basic Chart

```tsx
import Highcharts from "highcharts/esm/highcharts";
import { createChart } from "@dschz/solid-highcharts";

// Highcharts Chart component
const Chart = createChart(Highcharts);
```

#### Stock Chart

```tsx
// To create a StockChart
import Highcharts from "highcharts/esm/highstock";
import { createStockChart } from "@dschz/solid-highcharts";

// Highcharts StockChart component
const StockChart = createStockChart(Highcharts);
```

#### Map Chart

```tsx
// To create a MapChart
import Highcharts from "highcharts/esm/highmaps";
import { createMapChart } from "@dschz/solid-highcharts";

// Highcharts MapChart component
const MapChart = createMapChart(Highcharts);
```

#### Gantt Chart

```tsx
// To create a GanttChart
import Highcharts from "highcharts/esm/highcharts-gantt";
import { createGanttChart } from "@dschz/solid-highcharts";

// Highcharts GanttChart component
const GanttChart = createGanttChart(Highcharts);
```

#### Accessibility / Exporting Modules

For additional modules like `exporting` and `accessibility`, you simply import them to register with Highcharts:

```tsx
import Highcharts from "highcharts/esm/highcharts";
import "highcharts/esm/modules/accessibility";
import "highcharts/esm/modules/exporting";
import "highcharts/esm/modules/export-data";

import { createChart } from "@dschz/solid-highcharts";

const Chart = createChart(Highcharts);
```

**Note**: You may need to disable import sorting rules (like `simple-import-sort` or Prettier) for these imports to prevent automatic reordering that would break functionality as the additional modules must be imported **AFTER** the target Highcharts module import.

## 🔧 Component Props

All chart components returned from the factory functions accept the same props interface:

```tsx
type HighchartOptions = Highcharts.Options & {
  animation?: boolean | Partial<AnimationOptionsObject>;
};

type HighchartsComponentProps = HighchartOptions & {
  /** CSS class for container */
  class?: string;

  /** CSS styles for container */
  style?: JSX.CSSProperties;

  /** Access to container element: a variable, a callback, or an array of them */
  ref?: JSX.Ref<HTMLDivElement>;

  /** Callback when chart is created */
  onCreateChart?: (chart: Highcharts.Chart) => void;
};
```

### Props Examples

```tsx
// Basic styling
<Chart
  class="my-chart"
  style={{ height: '400px', border: '1px solid #ccc' }}
  title={{ text: 'Styled Chart' }}
  series={[{ type: 'line', data: [1, 2, 3] }]}
/>

// Chart reference and callbacks
<Chart
  ref={(container) => console.log('Container:', container)}
  onCreateChart={(chart) => {
    // Access chart instance
    chart.setTitle({ text: 'Updated Title' });

    // Add custom event listeners
    chart.container.addEventListener('click', () => {
      console.log('Chart clicked!');
    });
  }}
  series={[{ type: 'line', data: [1, 2, 3] }]}
/>
```

## ⚡ Reactivity

Every Highcharts option is a prop. The chart is created once, in the mounted container; when a prop changes, the chart is updated in place with [`chart.update`](https://api.highcharts.com/class-reference/Highcharts.Chart#update), animated according to the `animation` prop.

```tsx
const [data, setData] = createSignal([1, 2, 3]);

<Chart title={{ text: "Live" }} series={[{ type: "line", data: data() }]} animation={false} />;
```

### Async options

Props follow Solid 2's async model, so an option can come straight from an async memo:

```tsx
const series = createMemo(() => fetchSeries(symbol()));

<Errored fallback={(error) => <p>Failed to load: {String(error())}</p>}>
  <Chart title={{ text: symbol() }} series={series()} />
</Errored>;
```

- The chart is created when every option has a value. On a refetch it keeps its current options until the new ones land.
- A rejected value goes to the nearest `<Errored>` boundary.

### Stores

Changes are tracked per prop. A store passed as an option is read by Highcharts outside of Solid's tracking, so writes inside the store do not reach the chart on their own. Read it with `deep`, which tracks every nested value and returns plain data:

```tsx
import { createStore, deep } from "solid-js";

const [state, setState] = createStore({ series: [{ type: "line", data: [1, 2, 3] }] });

<Chart series={deep(state.series)} />;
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

## 🤝 Contributing

All contributions are welcome! Please see our [Contributing Guide](CONTRIBUTING.md) for details.

### Development Setup

```bash
# Clone the repository
git clone https://github.com/dsnchz/solid-highcharts.git
cd solid-highcharts

# Install dependencies
bun install

# Run tests
bun test

# Build the library
bun run build

# Start development server
bun start
```

## 📄 License

MIT © [Daniel Sanchez](https://github.com/dsnchz)
