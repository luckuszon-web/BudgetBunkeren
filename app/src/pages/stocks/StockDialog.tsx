import { Link } from "@tanstack/react-router";
import { FileSearch, MessageCircle } from "lucide-react";
import type { Mark, MarkKind } from "@/features/stock-marks";
import { MarkButtons } from "./MarkButtons";
import { AxisChart } from "@/components/charts/AxisChart";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { ageText } from "@/features/stock-signals";
import { fmtPct, fmtPrice, monthTicks, shortName, toneOf, type StockView } from "@/features/stock-view";

/** Detaljer for én aktie: kurs det seneste år med 200-dages snit, nøgletal og hvorfor den er værd at holde øje med. */
export function StockDialog({ v, mark, onMark, onClose }: { v: StockView; mark: Mark; onMark: (k: MarkKind, on: boolean) => void; onClose: () => void }) {
  const { chart, stats: s } = v, n = Math.min(252, chart.c.length), from = chart.c.length - n;
  const dates = chart.d.slice(from), closes = chart.c.slice(from);
  const ma = closes.map((_, k) => { const i = from + k; return i >= 199 ? chart.c.slice(i - 199, i + 1).reduce((a, b) => a + b, 0) / 200 : null; });
  const ticks = monthTicks(dates);
  const name = shortName(chart);
  const q = `Forklar kort og neutralt, hvad det kan betyde at ${name} (${chart.symbol}) lige nu viser: ${v.signals.map((x) => x.title).join(", ") || "ingen særlige mønstre"}. Hvad bør man undersøge? Ikke en anbefaling.`;
  const stat = (k: string, val: string, tone = "") => <div className="rounded-xl bg-muted/50 px-3 py-2"><dt className="text-xs text-muted-foreground">{k}</dt><dd className={`text-sm font-medium num ${tone}`}>{val}</dd></div>;
  return (
    <Modal open onClose={onClose} title={name}
      footer={<Button onClick={onClose}>Luk</Button>}>
      <p className="mb-2 text-sm text-muted-foreground">{chart.symbol} · {chart.exchange} · <b className="text-foreground num">{fmtPrice(s.price, chart.currency)}</b> <span className={`num ${toneOf(s.change1d)}`}>{fmtPct(s.change1d)}</span></p>
      <MarkButtons mark={mark} onSet={onMark} className="mb-3" />
      <AxisChart labels={dates} ticks={ticks} height={180} fmt={(x) => fmtPrice(x)}
        series={[{ name: "Kurs", color: "var(--color-chart-1)", values: closes }, { name: "200-dages snit", color: "var(--color-chart-3)", values: ma }]} />
      <dl className="mt-3 grid grid-cols-3 gap-2">
        {stat("1 måned", fmtPct(s.change1m), toneOf(s.change1m))}{stat("1 år", fmtPct(s.change1y), toneOf(s.change1y))}{stat("Fra årets top", fmtPct(s.fromHigh), toneOf(s.fromHigh))}
        {stat("Årets top", fmtPrice(s.high52))}{stat("Årets bund", fmtPrice(s.low52))}{stat("RSI (14)", s.rsi14 == null ? "–" : String(Math.round(s.rsi14)))}
      </dl>
      <h3 className="mb-1 mt-4 text-sm font-semibold">{v.signals.length ? "Derfor er den værd at holde øje med" : "Ingen særlige mønstre lige nu"}</h3>
      <ul className="space-y-2">
        {v.signals.map((x) => <li key={x.id} className="text-sm"><b className={x.tone === "caution" ? "text-warning" : ""}>{x.title}</b> <span className="text-xs text-muted-foreground">({ageText(x.age)})</span><p className="text-muted-foreground">{x.text}</p></li>)}
      </ul>
      <Link to="/aktier/analyse" search={{ s: chart.symbol }} onClick={onClose} className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"><FileSearch size={16} />Fuld analyse</Link>
      <Link to="/raadgiver" search={{ q }} onClick={onClose} className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary"><MessageCircle size={14} />Spørg rådgiveren om {name}</Link>
      <p className="mt-3 text-xs text-muted-foreground">Kun kursmønstre – ikke en anbefaling. Kurser fra Yahoo Finance, kan være forsinkede.</p>
    </Modal>
  );
}
