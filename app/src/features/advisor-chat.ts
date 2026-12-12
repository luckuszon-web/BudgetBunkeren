/**
 * Rådgiverens samtale – delt mellem siden /raadgiver og det lille chatvindue (samme samtale begge steder).
 * Gemmes på enheden (localStorage via `privateKey`), så den overlever genindlæsning.
 */
import { useCallback, useEffect, useState } from "react";
import { privateKey } from "@/lib/demo-mode";
import { todayIso } from "@/lib/today";
import { buildAdvisorContext } from "./advisor-context";
import { isStockQuestion, loadStockItems, stockContext } from "./advisor-stocks";
import { runStockAnalysis } from "./stock-run-analysis";
import { useFinance } from "./finance-store";
import { macroLines } from "./macro";
import { macroSnapshot } from "./macro-advisor";
import { macroSummary } from "./macro-summary";
import { useResource, useServices } from "./services-context";

export interface StockJob { symbols: { symbol: string; name: string }[]; done: number; current?: string; error?: string }
export interface ChatMsg { role: "user" | "assistant"; content: string; error?: boolean }
const KEY = "advisorChat", EVENT = "bb-advisor-chat";
const load = (): ChatMsg[] => { try { return JSON.parse(localStorage.getItem(privateKey(KEY)) || "[]") as ChatMsg[]; } catch { return []; } };
const store = (m: ChatMsg[]) => {
  try { localStorage.setItem(privateKey(KEY), JSON.stringify(m.slice(-20))); } catch { /* ok */ }
  window.dispatchEvent(new Event(EVENT));
};
const macroSnap = (d: Parameters<typeof macroLines>[0] | null) => { if (!d) return null; const l = macroLines(d); return macroSnapshot(l, macroSummary(l)); };

export function useAdvisorChat() {
  const { state, derived, user } = useFinance();
  const sv = useServices(), { server } = sv;
  const plan = useResource((s) => s.plan.fetchPlan(user?.id ?? "").catch(() => null), [user?.id]);
  // De nyeste samfundstal (gemt på enheden i 6 timer) – så rådgiveren kan koble renter og inflation til dine tal
  const macro = useResource((s) => s.macro.load().catch(() => s.macro.cached()));
  const [msgs, setMsgsState] = useState<ChatMsg[]>(load), [busy, setBusy] = useState(false);
  // Aktier med høj teknisk score, der mangler en frisk AI-vurdering (kan analyseres fra chatten), og igangværende analyser
  const [pending, setPending] = useState<{ symbol: string; name: string }[]>([]), [job, setJob] = useState<StockJob | null>(null);
  useEffect(() => { const f = () => setMsgsState(load()); window.addEventListener(EVENT, f); return () => window.removeEventListener(EVENT, f); }, []);
  const setMsgs = useCallback((m: ChatMsg[]) => { setMsgsState(m); store(m); }, []);

  const ask = async (q: string) => {
    q = q.trim();
    if (!q || busy || !derived || !state.data) return;
    const next = [...msgs, { role: "user" as const, content: q }];
    setMsgs(next); setBusy(true);
    try {
      const context: Record<string, unknown> = buildAdvisorContext(derived, state.data.categories, plan.data ?? null, todayIso(), macroSnap(macro.data ?? null));
      if (next.filter((m) => m.role === "user").slice(-3).some((m) => isStockQuestion(m.content))) {
        try {
          const { items, source } = await loadStockItems(sv);
          const sc = stockContext(items, sv.stockAnalysis.list(), todayIso(), source);
          context.aktier = sc.data; setPending(sc.pending);
        } catch (e) { context.aktier = { fejl: "Aktiedata kunne ikke hentes: " + (e instanceof Error ? e.message : String(e)) }; setPending([]); }
      }
      const answer = await server.advisor(next.filter((m) => !m.error).map(({ role, content }) => ({ role, content })), context);
      setMsgs([...next, { role: "assistant", content: answer || "(Intet svar.)" }]);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setMsgs([...next, { role: "assistant", error: true, content: /fetch|404|not found/i.test(msg) ? "Rådgiveren er ikke sat op endnu (serverfunktionen eller ANTHROPIC_API_KEY mangler i Supabase)." : msg }]);
    } finally { setBusy(false); }
  };
  /** Lav AI-vurdering af de ventende aktier én ad gangen, og spørg så rådgiveren igen. */
  const analyzePending = async () => {
    if (!pending.length || job || busy) return;
    const list = pending; let done = 0, error: string | undefined;
    setPending([]);
    for (const s of list) {
      setJob({ symbols: list, done, current: s.name });
      try { await runStockAnalysis(sv, s.symbol); } catch (e) { error = `${s.name}: ${e instanceof Error ? e.message : String(e)}`; }
      done++;
    }
    setJob(null);
    await ask(`Jeg har nu fået AI-vurderet ${list.map((s) => s.name).join(", ")}${error ? ` (fejl ved ${error})` : ""}. Hvilke aktier har nu teknisk score over 85 og en købsanbefaling?`);
  };
  return { msgs, busy, ask, pending, job, analyzePending, reset: () => { setMsgs([]); setPending([]); }, ready: !!derived && !!state.data };
}
