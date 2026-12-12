import { Link } from "@tanstack/react-router";
import { Home, Landmark, PiggyBank, Wallet } from "lucide-react";
import type { PersonalCard } from "@/features/macro-personal";

const ICON = { salary: Wallet, debt: Landmark, savings: PiggyBank, home: Home };
const TONE = { good: "bg-success/15 text-success", bad: "bg-destructive/15 text-destructive", neutral: "bg-accent text-accent-foreground" };

/** "Hvad betyder det for dig" – samfundstallene regnet om til dine tal. */
export function MacroPersonal({ cards }: { cards: PersonalCard[] }) {
  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {cards.map((c) => {
        const Icon = ICON[c.id];
        return (
          <li key={c.id} className="flex gap-3 rounded-2xl border border-border bg-card p-3">
            <span className={`grid size-9 shrink-0 place-items-center rounded-full ${TONE[c.tone]}`}><Icon size={18} /></span>
            <div className="min-w-0">
              <p className="text-sm font-semibold">{c.title}</p>
              <p className="text-sm text-muted-foreground">{c.text}</p>
              {c.missing && c.id !== "salary" && <Link to="/planlaeg" className="mt-1 inline-block text-sm font-medium text-primary">Gå til Planlæg</Link>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
