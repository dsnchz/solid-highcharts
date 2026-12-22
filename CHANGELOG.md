# @dschz/solid-highcharts

## 1.0.2

### Patch Changes

- b2f7056: The package ships an `llms.txt` agent cheatsheet, a dense summary of the API for coding agents, on npm and JSR.

## 1.0.1

### Patch Changes

- Highcharts 13 is now required: the `highcharts` peer range is `^13.0.0` (was `>=12.0.1`), the same range on npm and JSR. On Highcharts 12, stay on 1.0.0, the last version that accepts it.

  The JSR package is published again. 1.0.0 never reached JSR: the registry publishes only an exact version, `^` or `~` range, and refused `>=12.0.1`.

## 1.0.0

### Major Changes

- d619821: Solid 2.0. This release requires `solid-js` ^2.0.0 and `@solidjs/web` ^2.0.0 (both peer dependencies); 0.2.x stays the Solid 1 line. The API is unchanged: `createChart`, `createStockChart`, `createMapChart` and `createGanttChart`, with the same props and callbacks.

  - Async data works: an option can come from an async memo. While `series` first load, the container shows a placeholder (the chart's frame under Highcharts' own loading label); the chart is created with all its options when they land, and keeps its series during a refetch. A pending option other than `series` delays creating the chart.
  - A prop that becomes `undefined` is left out of the update instead of being handed to Highcharts, which throws on an explicit `undefined` for some options.
  - A chart Highcharts fails to create is removed from Highcharts' registry.
  - Server rendering and hydration: the server renders the container, and the chart is created in it after hydration. Series the server streamed are used as they are, with no placeholder.
  - New dependency: `@dschz/try-catch`.
  - A chart never suspends a `<Loading>` around it; to show a boundary's fallback instead of the chart, read the value outside the chart (`<Show when={series()}>`).
  - A rejected async option, or an error Highcharts throws while creating or updating a chart, goes to the nearest `<Errored>` boundary. The chart is kept while the fallback is shown, and `reset()` brings the same chart back.
  - The chart is no longer updated a second time right after it is created; `chart.update` runs only when a prop changes.
  - The `ref` prop takes any Solid ref: a variable (`ref={el}`), a callback, or an array of them (it was typed as a callback only).
  - Changes are tracked per prop. A store passed as an option no longer updates the chart on nested writes; read it with `deep` (`series={deep(state.series)}`).
  - The `highcharts` peer range is `>=12.0.1` (was `>=12.0.0`): the 12.0.0 npm package was published without `highcharts.js` and its type declarations. Highcharts 13 is supported.
  - Package: a `solid` export condition ships a JSX-preserved build, so Solid-aware bundlers (SolidStart, `@solidjs/vite-plugin`) compile it for their own target. JSR now publishes the compiled build instead of `.tsx` source, which JSR does not compile.

## 0.2.0

### Minor Changes

- **🎨 Styling Improvements**:
  - Added default `solid-highcharts` base class to support global styling.
- **📚 Documentation Updates**:
  - Updated Styling and Theming section with accurate base class examples
  - Added dark mode styling patterns
  - Fixed incorrect `.highcharts-container` references

### Breaking Changes

None. This is a non-breaking enhancement that adds styling capabilities.

## 0.1.2

### Patch Changes

- adds jsr score badge to readme

## 0.1.1

### Patch Changes

- fixes readme typo

## 0.1.0 (2025-06-04)

### 🎉 Initial Release

This is the first stable release of `@dschz/solid-highcharts`, a comprehensive SolidJS wrapper for Highcharts that provides type-safe, reactive chart components.

### ✨ Features

- **📊 Complete Highcharts Support**: Factory functions for all Highcharts variants
  - `createChart()` - Standard charts (line, bar, pie, etc.)
  - `createStockChart()` - Financial and time-series data visualization
  - `createMapChart()` - Geographical data visualization
  - `createGanttChart()` - Project management and timeline visualization
- **🎯 Type-Safe**: Full TypeScript support with proper type inference
- **⚡ Reactive**: Seamless integration with SolidJS reactivity system
- **🧹 Lifecycle Management**: Automatic chart cleanup and memory management
- **📱 Responsive**: Built-in responsive chart behavior
- **🔄 Chart Updates**: Reactive updates when props change (with Gantt chart considerations)
- **🎨 Full Customization**: Complete access to all Highcharts configuration options
- **📦 ESM Ready**: Full support for Highcharts v12+ ESM imports

### 🔧 Core Components

- **Base Factory**: `createChartComponent()` - Low-level component factory
- **Chart Types**: Pre-configured factories for all Highcharts chart types
- **TypeScript Types**: Comprehensive type definitions for all chart variants
- **Props Interface**: Clean, extensible component props with callbacks and styling

### 🏗️ Architecture

- **Minimal Abstraction**: Direct mapping to Highcharts options API
- **Discrete Series Objects**: Type-safe patterns for dynamic chart types
- **Native Type Preservation**: Respects Highcharts' native type system
- **Modular Design**: Import only what you need

### 📚 Documentation

- **Comprehensive README**: Complete setup and usage guide
- **⚖️ Licensing Information**: Clear guidance on Highcharts commercial licensing
- **📦 Installation Guide**: Multiple package manager support (npm, yarn, pnpm, bun)
- **🔧 Configuration Examples**: Real-world usage patterns
- **📈 Performance Tips**: SolidJS-specific optimization guidance
- **🎨 Styling Guide**: CSS and theming examples
- **🧪 Testing Examples**: Unit and integration testing patterns

### 🎮 Playground & Examples

- **Interactive Playground**: Comprehensive demo application
- **Chart Showcase**: Examples for all chart types
  - Basic Charts (line, bar, area, pie with dynamic switching)
  - Stock Charts with real-time data simulation
  - Map Charts with real topology data and multiple regions
  - Gantt Charts with project timeline examples
- **Navigation**: Modern sidebar navigation with active state detection
- **Responsive Design**: Mobile-friendly interface with Tailwind CSS

### 🧪 Testing Infrastructure

- **Test Setup**: Vitest + jsdom configuration
- **Testing Library**: SolidJS testing library integration
- **Example Tests**: Component rendering and interaction tests
- **Mock Support**: Highcharts mocking patterns for unit tests

### 🔄 Highcharts v12+ Support

- **ESM Imports**: Recommended import patterns for Highcharts v12+
- **Legacy Compatibility**: Backward compatibility with pre-v12 UMD imports
- **Module Loading**: Proper side-effect import patterns for additional modules
- **Import Ordering**: Clear documentation on critical import sequence requirements

### 🐛 Known Limitations

- **Gantt Chart Reactivity**: Gantt charts are not reactive to prop changes due to Highcharts read-only property constraints
- **Import Ordering**: Highcharts modules must be imported after core module (documented)

### 💻 Development

- **Build System**: Vite-based build with TypeScript
- **Code Quality**: ESLint + Prettier configuration
- **Package Management**: Bun-optimized development workflow
- **CI/CD**: GitHub Actions workflow for testing and publishing

### 🔗 Dependencies

- **SolidJS**: ^1.8.0+ (peer dependency)
- **Highcharts**: 12.0.0+ (peer dependency)
- **TypeScript**: Full type support with strict mode

### 📄 License

- **Wrapper Library**: MIT License
- **Highcharts**: Commercial license required for commercial use (see documentation)
