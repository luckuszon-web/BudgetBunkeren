import { useSearch } from "@tanstack/react-router";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useAdvisorChat } from "@/features/advisor-chat";
import { AdvisorChat } from "./AdvisorChat";

/** Spørg om din økonomi. Rådgiveren (AI på serveren) ser et sammendrag af tallene – ikke de enkelte posteringer. */
export function AdvisorPage() {
  const chat = useAdvisorChat();
  const search = useSearch({ from: "/raadgiver" });
  return (
    <>
      <PageHeader title="Rådgiver" subtitle="Spørg om din økonomi" action={chat.msgs.length ? <Button onClick={chat.reset}>Ny samtale</Button> : undefined} />
      <Card>
        <p className="mb-3 text-xs text-muted-foreground">Rådgiveren ser et sammendrag af dine tal (pr. måned og kategori, faste udgifter, budgetter, mål og formue) og de nyeste samfundstal (renter, inflation, boligpriser) – ikke de enkelte posteringer. Svarene er vejledende og kan indeholde fejl.</p>
        <AdvisorChat chat={chat} initial={search.q ?? ""} />
      </Card>
    </>
  );
}
