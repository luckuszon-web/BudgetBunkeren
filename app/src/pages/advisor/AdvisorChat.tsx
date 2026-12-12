import { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { useAdvisorChat } from "@/features/advisor-chat";
import { Formatted } from "./Formatted";
import { StockJobPanel } from "./StockJobPanel";

const SUGGESTIONS = ["Hvorfor har jeg brugt mere denne måned?", "Find aktier med teknisk score over 85 og en købsanbefaling", "Hvor kan jeg spare 1.000 kr. om måneden?", "Hvordan når jeg mine opsparingsmål hurtigere?",
  "Hvilke abonnementer og faste udgifter bør jeg se på?", "Er min økonomi sund? Giv mig de tre vigtigste råd.",
  "Skal jeg binde renten på mit boliglån?", "Hvad betyder renten og inflationen for min opsparing?"];

/** Selve samtalen: beskeder, forslag og skrivefelt. `compact` = i det lille chatvindue (færre forslag, ruller indeni). */
export function AdvisorChat({ chat, initial = "", compact = false }: { chat: ReturnType<typeof useAdvisorChat>; initial?: string; compact?: boolean }) {
  const { msgs, busy, ask, pending, job, analyzePending } = chat;
  const [input, setInput] = useState(initial);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView?.({ behavior: "smooth", block: "end" }); }, [msgs, busy]);
  const send = (q: string) => { if (!q.trim() || busy || job) return; setInput(""); void ask(q); };

  return (
    <div className={compact ? "flex min-h-0 flex-1 flex-col" : ""}>
      <div className={`grid content-start gap-2.5 ${compact ? "min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3" : ""}`} aria-live="polite">
        {msgs.map((m, i) => (
          <div key={i} className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${m.role === "user" ? "justify-self-end rounded-br-md bg-accent" : `justify-self-start rounded-bl-md border ${m.error ? "border-destructive/40 text-destructive" : "border-border bg-background"}`}`}>
            {m.role === "user" ? m.content : <Formatted text={m.content} />}
          </div>
        ))}
        {!busy && <StockJobPanel pending={pending} job={job} disabled={busy} onRun={() => void analyzePending()} />}
        {busy && <div className="justify-self-start rounded-2xl border border-border px-3.5 py-2.5 text-sm text-muted-foreground">Tænker over dine tal …</div>}
        {!msgs.length && !busy && <p className="text-sm text-muted-foreground">Stil et spørgsmål, eller vælg et af forslagene herunder.</p>}
        {msgs.length <= 1 && !busy && (
          <div className="mt-1 flex flex-wrap gap-2">{(compact ? SUGGESTIONS.slice(0, 4) : SUGGESTIONS).map((s) => <button key={s} type="button" onClick={() => send(s)} className="rounded-full border border-border px-3 py-1 text-left text-sm hover:bg-accent">{s}</button>)}</div>
        )}
        <div ref={end} />
      </div>
      <form className={`grid grid-cols-[1fr_auto] items-end gap-2 ${compact ? "border-t border-border p-2.5" : "mt-3"}`} onSubmit={(e) => { e.preventDefault(); send(input); }}>
        <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={compact ? 1 : 2} maxLength={2000} placeholder="Skriv et spørgsmål …" aria-label="Dit spørgsmål"
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }}
          className="w-full resize-none rounded-xl border border-border bg-card px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring/30" />
        <Button type="submit" variant="primary" disabled={busy || !input.trim()} icon={<Send size={16} />}>{compact ? <span className="sr-only">Send</span> : "Send"}</Button>
      </form>
    </div>
  );
}
