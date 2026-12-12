export type AnalysisTab = "overblik" | "teknisk" | "regnskab" | "nyheder";
const TABS: [AnalysisTab, string][] = [["overblik", "Overblik"], ["teknisk", "Teknisk"], ["regnskab", "Regnskab"], ["nyheder", "Nyheder"]];

/** Faner på analysen: vurdering og alarmer først, detaljerne et tryk væk. */
export function AnalysisTabs({ tab, onTab }: { tab: AnalysisTab; onTab: (t: AnalysisTab) => void }) {
  return (
    <div role="tablist" aria-label="Analysens dele" className="flex gap-1 overflow-x-auto rounded-xl bg-muted p-1 [scrollbar-width:none]">
      {TABS.map(([k, l]) => (
        <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => onTab(k)}
          className={`min-h-9 flex-1 whitespace-nowrap rounded-lg px-3 text-sm font-medium transition-colors ${tab === k ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>{l}</button>
      ))}
    </div>
  );
}
