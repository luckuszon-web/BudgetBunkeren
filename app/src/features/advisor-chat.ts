/**
 * Rådgiverens samtale – delt mellem siden /raadgiver og det lille chatvindue (samme samtale begge steder).
 * Gemmes på enheden (localStorage via `privateKey`), så den overlever genindlæsning.
 */
import { useCallback, useEffect, useState } from "react";
import { privateKey } from "@/lib/demo-mode";
import { todayIso } from "@/lib/today";
import { buildAdvisorContext } from "./advisor-context";
import { useFinance } from "./finance-store";
import { macroLines } from "./macro";
import { macroSnapshot } from "./macro-advisor";
import { macroSummary } from "./macro-summary";
import { useResource, useServices } from "./services-context";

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
  const { server } = useServices();
  const plan = useResource((s) => s.plan.fetchPlan(user?.id ?? "").catch(() => null), [user?.id]);
  // De nyeste samfundstal (gemt på enheden i 6 timer) – så rådgiveren kan koble renter og inflation til dine tal
  const macro = useResource((s) => s.macro.load().catch(() => s.macro.cached()));
  const [msgs, setMsgsState] = useState<ChatMsg[]>(load), [busy, setBusy] = useState(false);
  useEffect(() => { const f = () => setMsgsState(load()); window.addEventListener(EVENT, f); return () => window.removeEventListener(EVENT, f); }, []);
  const setMsgs = useCallback((m: ChatMsg[]) => { setMsgsState(m); store(m); }, []);

  const ask = async (q: string) => {
    q = q.trim();
    if (!q || busy || !derived || !state.data) return;
    const next = [...msgs, { role: "user" as const, content: q }];
    setMsgs(next); setBusy(true);
    try {
      const answer = await server.advisor(next.filter((m) => !m.error).map(({ role, content }) => ({ role, content })),
        buildAdvisorContext(derived, state.data.categories, plan.data ?? null, todayIso(), macroSnap(macro.data ?? null)));
      setMsgs([...next, { role: "assistant", content: answer || "(Intet svar.)" }]);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setMsgs([...next, { role: "assistant", error: true, content: /fetch|404|not found/i.test(msg) ? "Rådgiveren er ikke sat op endnu (serverfunktionen eller ANTHROPIC_API_KEY mangler i Supabase)." : msg }]);
    } finally { setBusy(false); }
  };
  return { msgs, busy, ask, reset: () => setMsgs([]), ready: !!derived && !!state.data };
}
