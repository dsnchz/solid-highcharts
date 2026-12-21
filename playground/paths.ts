/**
 * An app path under the deployed base: "/solid-highcharts/stock-charts" on GitHub Pages,
 * "/stock-charts" in dev. The router never adds its base to an href that starts with "/", so
 * every in-app link needs this.
 */
export const withBase = (path: string) => import.meta.env.BASE_URL + path.slice(1);
