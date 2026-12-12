import { Link } from "@tanstack/react-router";
import { Maximize2, RotateCcw, X } from "lucide-react";
import { useAdvisorChat } from "@/features/advisor-chat";
import { AdvisorChat } from "./AdvisorChat";

/** Det lille chatvindue med rådgiveren (samme samtale som på siden Rådgiver). */
export function AdvisorPanel({ onClose }: { onClose: () => void }) {
  const chat = useAdvisorChat();
  const icon = "rounded-lg p-1.5 text-muted-foreground hover:bg-accent";
  return (
    <section role="dialog" aria-label="Rådgiver" className="fixed inset-x-3 bottom-[calc(8.25rem+env(safe-area-inset-bottom))] z-40 flex h-[min(34rem,calc(100dvh-13rem))] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl md:inset-x-auto md:bottom-20 md:left-64 md:h-[32rem] md:w-[24rem]">
      <header className="flex items-center gap-1 border-b border-border px-3 py-2">
        <p className="min-w-0 flex-1 font-semibold">Rådgiver <span className="text-xs font-normal text-muted-foreground">· AI</span></p>
        {chat.msgs.length > 0 && <button type="button" onClick={chat.reset} aria-label="Ny samtale" title="Ny samtale" className={icon}><RotateCcw size={16} /></button>}
        <Link to="/raadgiver" onClick={onClose} aria-label="Åbn som hel side" title="Åbn som hel side" className={icon}><Maximize2 size={16} /></Link>
        <button type="button" onClick={onClose} aria-label="Luk rådgiver" className={icon}><X size={18} /></button>
      </header>
      <AdvisorChat chat={chat} compact />
    </section>
  );
}
