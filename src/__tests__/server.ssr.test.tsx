import { renderToString } from "@solidjs/web";
import { describe, expect, test, vi } from "vitest";

import { createChart } from "../index";
import type { HighchartsCoreModule } from "../types";

describe("server rendering", () => {
  test("renders the container without creating a chart", () => {
    const Highcharts = { chart: vi.fn() } as unknown as HighchartsCoreModule;
    const Chart = createChart(Highcharts);

    const html = renderToString(() => (
      <Chart class="server" title={{ text: "Server" }} series={[{ type: "line", data: [1] }]} />
    ));

    // The container renders; the chart itself is created on the client.
    expect(html).toContain('class="solid-highcharts server"');
    expect(Highcharts.chart).not.toHaveBeenCalled();
  });
});
