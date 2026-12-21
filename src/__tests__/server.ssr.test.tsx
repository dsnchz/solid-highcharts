import { renderToStream, renderToString } from "@solidjs/web";
import type * as Highcharts from "highcharts";
import { createMemo } from "solid-js";
import { describe, expect, test, vi } from "vitest";

import { createChart } from "../index";
import type { HighchartsCoreModule } from "../types";

describe("server rendering", () => {
  test("renders the container without creating a chart", () => {
    const Highcharts = { chart: vi.fn() } as unknown as HighchartsCoreModule;
    const Chart = createChart(Highcharts);

    const html = renderToString(() => (
      <Chart
        class="server"
        title={{ text: "Server" }}
        // Options are read on the server, but not serialized: functions are fine.
        tooltip={{ formatter: () => "tooltip" }}
        series={[{ type: "line", data: [1] }]}
      />
    ));

    // The container renders; the chart itself is created on the client.
    expect(html).toContain('class="solid-highcharts server"');
    expect(Highcharts.chart).not.toHaveBeenCalled();
  });

  test("a streamed render waits for async series and serializes them once", async () => {
    const Chart = createChart({ chart: vi.fn() } as unknown as HighchartsCoreModule);
    const request = Promise.withResolvers<Highcharts.SeriesOptionsType[]>();
    const App = () => {
      const series = createMemo(() => request.promise);
      return <Chart class="server" series={series()} />;
    };

    const rendered = Promise.withResolvers<string>();
    let html = "";
    renderToStream(() => <App />).pipe({
      write: (chunk: string) => (html += chunk),
      end: () => rendered.resolve(html),
    });
    request.resolve([{ type: "line", data: [4, 8, 15] }]);
    await rendered.promise;

    expect(html).toContain('class="solid-highcharts server"');
    // The app's own memo carries the data to the client; the chart adds no copy of it.
    expect(html.split("[4,8,15]")).toHaveLength(2);
  });
});
