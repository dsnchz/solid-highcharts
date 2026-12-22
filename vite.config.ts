import solidPlugin from "@solidjs/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import path from "path";
import { defineConfig as defineViteConfig, mergeConfig } from "vite";
import { configDefaults, defineConfig as defineVitestConfig } from "vitest/config";

const TEST_EXCLUDES = [
  ...configDefaults.exclude,
  "src/index.tsx",
  "playground",
  "server",
  // The hydration lane has its own configs (vite.config.hydration*.ts).
  "src/**/*.hydration*.test.{ts,tsx}",
];
const COVERAGE_EXCLUDE = [...TEST_EXCLUDES, "src/__tests__/**"];

const viteConfig = defineViteConfig(({ command, isPreview }) => ({
  // `vite build` builds the playground, which GitHub Pages serves under /solid-highcharts/, and
  // `vite preview` serves that build the same way. (The library itself is built by tsdown, into dist.)
  base: command === "build" || isPreview ? "/solid-highcharts/" : "/",
  plugins: [tailwindcss(), solidPlugin()],
  server: {
    port: 3000,
    proxy: {
      "/api": "http://localhost:8000",
    },
  },
  build: {
    target: "esnext",
    outDir: "playground/dist",
  },
  resolve: {
    // Solid's development build, with its diagnostics, for development and tests only.
    conditions: command === "build" || isPreview ? ["browser"] : ["development", "browser"],
    alias: {
      "~": path.resolve(import.meta.dirname, "./src"),
    },
  },
}));

const vitestConfig = defineVitestConfig({
  test: {
    globals: true,
    projects: [
      {
        extends: true,
        test: {
          name: "dom",
          environment: "jsdom",
          setupFiles: ["./setupTests.ts"],
          exclude: [...TEST_EXCLUDES, "**/*.ssr.test.{ts,tsx}"],
        },
      },
      {
        // Server rendering: Node, the server builds of Solid, and SSR-compiled JSX.
        extends: true,
        resolve: { conditions: ["node"] },
        test: {
          name: "ssr",
          environment: "node",
          include: ["src/**/*.ssr.test.{ts,tsx}"],
        },
      },
    ],
    coverage: {
      provider: "istanbul",
      include: ["src/**/*.{ts,tsx}"],
      exclude: COVERAGE_EXCLUDE,
      // Every line, statement and function is covered. Branches stop short of 100%: Solid's
      // compiler generates one branch per dynamic JSX attribute (the container's `class` and
      // `style`) that istanbul maps onto the attribute and no test can reach.
      thresholds: {
        lines: 100,
        statements: 100,
        functions: 100,
        branches: 93,
      },
    },
  },
});

export default defineViteConfig((env) => mergeConfig(viteConfig(env), vitestConfig));
