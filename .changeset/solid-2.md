---
"@dschz/solid-highcharts": major
---

Solid 2.0. This release requires `solid-js` ^2.0.0 and `@solidjs/web` ^2.0.0 (both peer dependencies); 0.2.x stays the Solid 1 line. The API is unchanged: `createChart`, `createStockChart`, `createMapChart` and `createGanttChart`, with the same props and callbacks.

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
