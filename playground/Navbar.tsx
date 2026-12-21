import { useLocation } from "@solidjs/router";

export const Navbar = () => {
  const location = useLocation();

  const getLinkClass = (path: string) => [
    "block px-3 py-2 rounded-md hover:bg-gray-700 transition-colors",
    location.pathname === path ? "bg-gray-700 text-white" : "text-gray-300 hover:text-white",
  ];

  return (
    <nav class="bg-gray-800 text-white h-full flex flex-col">
      <div class="px-4 py-3 border-b border-gray-700">
        <div class="text-xl font-bold">Solid Highcharts Playground</div>
        <div class="text-sm text-gray-300">Interactive examples of all chart types</div>
      </div>

      <div class="p-4 space-y-2 flex-1">
        <a href="/" class={getLinkClass("/")}>
          🏠 Home
        </a>

        <a href="/basic-charts" class={getLinkClass("/basic-charts")}>
          📊 Basic Charts
        </a>

        <a href="/stock-charts" class={getLinkClass("/stock-charts")}>
          📈 Stock Charts
        </a>

        <a href="/map-charts" class={getLinkClass("/map-charts")}>
          🗺️ Map Charts
        </a>

        <a href="/gantt-charts" class={getLinkClass("/gantt-charts")}>
          📅 Gantt Charts
        </a>
      </div>

      <div class="p-4 border-t border-gray-700 mt-auto">
        <div class="text-xs text-gray-400">Built with SolidJS + Highcharts</div>
      </div>
    </nav>
  );
};
