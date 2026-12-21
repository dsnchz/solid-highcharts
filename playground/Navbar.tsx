import { For } from "solid-js";

import { withBase } from "./paths";

const LINKS = [
  { href: "/", label: "🏠 Home" },
  { href: "/basic-charts", label: "📊 Basic Charts" },
  { href: "/stock-charts", label: "📈 Stock Charts" },
  { href: "/map-charts", label: "🗺️ Map Charts" },
  { href: "/gantt-charts", label: "📅 Gantt Charts" },
] as const;

export const Navbar = () => {
  return (
    <nav class="bg-gray-800 text-white h-full flex flex-col">
      <div class="px-4 py-3 border-b border-gray-700">
        <div class="text-xl font-bold">Solid Highcharts Playground</div>
        <div class="text-sm text-gray-300">Interactive examples of all chart types</div>
      </div>

      <div class="p-4 space-y-2 flex-1">
        <For each={LINKS}>
          {(link) => (
            // The router marks the link of the current page with aria-current="page".
            <a
              href={withBase(link.href)}
              class="block px-3 py-2 rounded-md text-gray-300 hover:bg-gray-700 hover:text-white transition-colors aria-[current=page]:bg-gray-700 aria-[current=page]:text-white"
            >
              {link.label}
            </a>
          )}
        </For>
      </div>

      <div class="p-4 border-t border-gray-700 mt-auto">
        <div class="text-xs text-gray-400">Built with SolidJS + Highcharts</div>
      </div>
    </nav>
  );
};
