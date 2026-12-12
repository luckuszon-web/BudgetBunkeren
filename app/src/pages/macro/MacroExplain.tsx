import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";
import type { MacroSnapshot } from "@/features/macro-advisor";
import { useServices } from "@/features/services-context";
import { Formatted } from "../advisor/Formatted";

const KEY = "bb-macro-explain";
interface Saved { sig: string; text: string; at: string }
const read = (): Saved | null => { try { return JSON.parse(localStorage.getItem(KEY) ?? "null") as Saved | null; } catch { return null; } };

/**
 * "Forklar mig sammenhængen": AI skriver 4-6 sætninger ud fra de offentlige tal. Svaret gemmes på enheden og
 * genbruges, til der kommer nye tal – så det koster højst ét kald pr. opdatering (typisk én gang om måneden).
 */
export function MacroExplain({ snapshot }: { snapshot: MacroSnapshot }) {
  const { server } = useServices();
  const sig = useMemo(() => JSON.stringify(snapshot.tal), [snapshot]);
  const [saved, setSaved] = useState<Saved | null>(() => { const s = read(); return s?.sig === sig ? s : null; });
  const [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null);
  const old = !saved ? read() : null;   // en ældre forklaring (fra før de nyeste tal) vises ikke

  const explain = async () => {
    setBusy(true); setError(null);
    try {
      const text = await server.explainMacro(snapshot);
      if (!text) throw new Error("Der kom ikke noget svar. Prøv igen senere.");
      const s = { sig, text, at: new Date().toISOString() };
      try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* vises stadig */ }
      setSaved(s);
    } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };

  return (
    <section aria-label="Forklaring" className="mb-4 rounded-2xl border border-border bg-card p-4 text-sm">
      {saved ? (
        <>
          <p className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Sparkles size={13} aria-hidden />Sammenhængen lige nu · skrevet af AI {new Date(saved.at).toLocaleDateString("da-DK", { day: "numeric", month: "short" })}</p>
          <div className="leading-relaxed"><Formatted text={saved.text} /></div>
          <Link to="/raadgiver" search={{ q: "Hvad betyder den aktuelle samfundsøkonomi for min økonomi?" }} className="mt-2 inline-block font-medium text-primary">Spørg rådgiveren, hvad det betyder for dig</Link>
        </>
      ) : (
        <>
          <button type="button" onClick={() => void explain()} disabled={busy} className="inline-flex items-center gap-1.5 font-medium text-primary disabled:opacity-60">
            <Sparkles size={15} aria-hidden className={busy ? "animate-pulse" : ""} />{busy ? "Skriver forklaring …" : old ? "Forklar de nye tal" : "Forklar mig sammenhængen"}
          </button>
          <p className="mt-1 text-xs text-muted-foreground">AI forklarer, hvordan tallene hænger sammen. Kun de offentlige tal sendes – intet om din økonomi.</p>
          {error && <p role="alert" className="mt-2 text-destructive">{error}</p>}
        </>
      )}
    </section>
  );
}
