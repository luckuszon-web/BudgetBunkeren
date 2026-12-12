import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { BellPlus, FileSearch, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input, Label, Select } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { useFinance } from "@/features/finance-store";
import { levelAlerts } from "@/features/stock-alert-form";
import { markOf } from "@/features/stock-marks";
import { MarkButtons } from "../MarkButtons";
import { OwnedReport } from "./OwnedReport";
import type { StockWatchApi } from "@/features/stock-watch";
import { fmtPct, fmtPrice, shortName, toneOf, type StockView } from "@/features/stock-view";
import type { StockAlert, WatchItem, WatchStatus } from "@/services/schemas-stock-watch";
import { AlertEditor } from "./AlertEditor";
import { AlertList } from "./AlertList";

const numOrNull = (v: string) => { const n = Number(v.replace(",", ".")); return v.trim() && Number.isFinite(n) && n > 0 ? n : null; };
const txt = (v: number | null) => (v == null ? "" : String(v));

/** Én aktie på watchlisten: status, note, køb/mål/stop (med alarmer), alle alarmer og seneste servertjek. */
export function WatchDialog({ item, view, techScore, api, onClose }: { item: WatchItem; view: StockView | null; techScore: number | null; api: StockWatchApi; onClose: () => void }) {
  const { actions } = useFinance();
  const cur = item.currency || view?.chart.currency || "", price = view?.stats.price ?? null, name = view ? shortName(view.chart) : item.name || item.symbol;
  const [status, setStatus] = useState<WatchStatus>(item.status), [note, setNote] = useState(item.note);
  const [buy, setBuy] = useState(txt(item.buy_price)), [target, setTarget] = useState(txt(item.target_price)), [stop, setStop] = useState(txt(item.stop_loss));
  const [mkAlerts, setMkAlerts] = useState(true), [busy, setBusy] = useState(false), [edit, setEdit] = useState<StockAlert | "new" | null>(null);
  const alerts = api.alertsFor(item.symbol), news = (item.signal?.news ?? []).filter((n) => n.important).slice(-3).reverse();
  const mark = markOf(item);
  const fail = (e: unknown) => actions.notify("error", e instanceof Error ? e.message : String(e));

  const save = async () => {
    setBusy(true);
    try {
      const it = await api.saveWatch({ symbol: item.symbol, name: item.name || view?.chart.name || "", currency: cur, ...(mark.watch ? { status } : {}), note: note.slice(0, 1000), buy_price: numOrNull(buy), target_price: numOrNull(target), stop_loss: numOrNull(stop) });
      const drafts = mkAlerts ? levelAlerts(it, alerts) : [];
      for (const d of drafts) await api.saveAlert(d);
      actions.notify("success", drafts.length ? `Gemt – ${drafts.length} ${drafts.length === 1 ? "alarm" : "alarmer"} oprettet.` : "Gemt.");
    } catch (e) { fail(e); } finally { setBusy(false); }
  };
  const remove = async () => { try { await api.removeWatch(item.symbol); actions.notify("success", `${name} er fjernet fra watchlisten.`); onClose(); } catch (e) { fail(e); } };

  if (edit) return <AlertEditor symbol={item.symbol} currency={cur} price={price} techScore={techScore} alert={edit === "new" ? undefined : edit} onSave={api.saveAlert} onClose={() => setEdit(null)} />;
  return (
    <Modal open onClose={onClose} title={name} footer={<><Button variant="danger" icon={<Trash2 size={16} />} onClick={() => void remove()}>Fjern</Button><Button onClick={onClose}>Luk</Button></>}>
      {view && <p className="mb-3 text-sm text-muted-foreground">{item.symbol} · <b className="text-foreground num">{fmtPrice(view.stats.price, cur)}</b> <span className={`num ${toneOf(view.stats.change1d)}`}>{fmtPct(view.stats.change1d)}</span></p>}
      <MarkButtons mark={mark} onSet={(k, on) => { const last = !on && [mark.owned, mark.watch, mark.star].filter(Boolean).length === 1; void api.setMark(item.symbol, k, on).then(() => { if (last) onClose(); }).catch(fail); }} className="mb-3" />
      {mark.owned && <OwnedReport report={item.report} muted={item.report_muted} onMute={(m) => void api.saveWatch({ symbol: item.symbol, report_muted: m }).then(() => actions.notify("success", m ? "Ugentlig rapport slået fra for denne aktie." : "Ugentlig rapport slået til.")).catch(fail)} />}
      <div className="mt-3 grid grid-cols-2 gap-2">
        {mark.watch && <Label text="Status"><Select value={status} onChange={(e) => setStatus(e.target.value as WatchStatus)}><option value="interessant">Watchlist</option><option value="afventer">Afventer køb</option></Select></Label>}
        <Label text={`Købspris${cur ? ` (${cur})` : ""}`}><Input inputMode="decimal" value={buy} onChange={(e) => setBuy(e.target.value)} className="num" /></Label>
        <Label text="Kursmål"><Input inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} className="num" /></Label>
        <Label text="Stop-loss"><Input inputMode="decimal" value={stop} onChange={(e) => setStop(e.target.value)} className="num" /></Label>
        <Label text="Note" className="col-span-2"><textarea value={note} maxLength={1000} rows={2} onChange={(e) => setNote(e.target.value)} className="w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground" /></Label>
      </div>
      <label className="mt-2 flex items-center gap-2 text-sm"><input type="checkbox" checked={mkAlerts} onChange={(e) => setMkAlerts(e.target.checked)} className="h-4 w-4 accent-[var(--color-primary)]" />Giv besked, når kursen når købspris, mål eller stop</label>
      <Button variant="primary" className="mt-2 w-full" disabled={busy} onClick={() => void save()}>Gem</Button>

      <div className="mb-2 mt-5 flex items-center justify-between"><h3 className="text-sm font-semibold">Alarmer</h3>
        <button type="button" onClick={() => setEdit("new")} className="inline-flex items-center gap-1 text-sm font-medium text-primary"><BellPlus size={15} />Ny alarm</button></div>
      <AlertList alerts={alerts} currency={cur} onEdit={setEdit} onRemove={(a) => void api.removeAlert(a.id).catch(fail)}
        onToggle={(a) => void api.saveAlert({ ...a, active: !a.active }).catch(fail)} />
      {api.local && <p className="mt-2 text-xs text-warning">Alarmerne gemmes kun på denne enhed og tjekkes ikke automatisk, før databasen er opdateret (opdater.html).</p>}

      {item.signal?.checkedAt && <p className="mt-3 text-xs text-muted-foreground">Sidst tjekket {item.signal.checkedAt}{item.signal.score != null ? ` · teknisk score ${item.signal.score}` : ""}{item.signal.trend ? ` · trend ${item.signal.trend}` : ""}</p>}
      {!!news.length && <ul className="mt-2 space-y-1">{news.map((n) => <li key={n.title} className="text-xs"><b className={n.impact === "negativ" ? "text-destructive" : n.impact === "positiv" ? "text-success" : ""}>{n.impact}</b> · {n.date} · {n.title}</li>)}</ul>}
      <Link to="/aktier/analyse" search={{ s: item.symbol }} onClick={onClose} className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold"><FileSearch size={16} />Fuld analyse</Link>
      <p className="mt-3 text-xs text-muted-foreground">Alarmer er påmindelser om at kigge nærmere – ikke købs- eller salgsanbefalinger.</p>
    </Modal>
  );
}
