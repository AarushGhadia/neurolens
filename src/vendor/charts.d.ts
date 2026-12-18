// Types for the side-effect script src/vendor/charts.js (window.Charts).
type Fmt = (v: number) => string
interface ChartsApi {
  bars(el: HTMLElement, o: { labels: string[]; values: number[]; format?: Fmt; tickFormat?: Fmt; height?: number;
    highlight?: number | number[] | null; dim?: number[]; reference?: { value: number; label: string } | { value: number; label: string }[] }): void
  line(el: HTMLElement, o: { labels: string[]; series: { name: string; values: (number | null)[]; colour?: string }[];
    format?: Fmt; height?: number; min?: number; max?: number; yTicks?: number[] }): { legend?: HTMLElement } | void
  barList(el: HTMLElement, rows: { label: string; value: number }[], o?: { format?: Fmt; thin?: boolean; colour?: string }): void
  fmt: { int: Fmt; compact: Fmt; pct: (digits?: number) => Fmt; [k: string]: unknown }
}
declare global { interface Window { Charts: ChartsApi } }
export {}
