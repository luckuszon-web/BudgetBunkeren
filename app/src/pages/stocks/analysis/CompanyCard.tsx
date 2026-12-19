import { Building2, Sparkles, ThumbsUp, Users } from "lucide-react";
import { Card } from "@/components/ui/Card";
import type { AiStock } from "@/services/schemas-stocks";

type Company = NonNullable<AiStock["company"]>;

function List({ title, icon, items }: { title: string; icon: React.ReactNode; items: readonly string[] }) {
  if (!items.length) return null;
  return (
    <div>
      <h3 className="mb-1 flex items-center gap-1.5 text-sm font-semibold">{icon}{title}</h3>
      <ul className="list-disc space-y-0.5 pl-5 text-sm">{items.map((x) => <li key={x}>{x}</li>)}</ul>
    </div>
  );
}

/** "Om virksomheden": hvad den laver, hvad den gør godt, USP'er mod konkurrenterne (AI'ens generelle viden – ikke dagens data). */
export function CompanyCard({ c, crypto }: { c: Company; crypto?: boolean }) {
  return (
    <Card>
      <h2 className="flex items-center gap-2 text-base font-semibold"><Building2 size={18} className="text-primary" aria-hidden />{crypto ? "Om projektet" : "Om virksomheden"}</h2>
      {c.about && <p className="mt-2 text-sm">{c.about}</p>}
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <List title={crypto ? "Styrker" : "Det gør de godt"} icon={<ThumbsUp size={14} className="text-success" aria-hidden />} items={c.strengths} />
        <List title={crypto ? "Det adskiller den (USP'er)" : "Det adskiller dem (USP'er)"} icon={<Sparkles size={14} className="text-warning" aria-hidden />} items={c.usp} />
      </div>
      {!!c.competitors.length && <p className="mt-3 flex flex-wrap items-center gap-1.5 text-sm"><Users size={14} className="text-muted-foreground" aria-label="Konkurrenter" /><span className="text-muted-foreground">Konkurrenter:</span>
        {c.competitors.map((x) => <span key={x} className="rounded-full bg-muted px-2 py-0.5 text-xs">{x}</span>)}</p>}
      <p className="mt-3 text-xs text-muted-foreground">Ud fra AI'ens generelle viden om {crypto ? "projektet" : "virksomheden og branchen"} – ikke dagens data.</p>
    </Card>
  );
}
