import { useState, type ReactNode } from "react";
import { Landmark, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Select } from "@/components/ui/Field";
import { useFinance } from "@/features/finance-store";
import { useAction, useResource, useServices } from "@/features/services-context";
import { privateKey } from "@/lib/demo-mode";
import { AppSteps, Step } from "./AppSteps";

const HIDE_KEY = "bb-opsaetning-skjult";

/**
 * Kom i gang: vises på forsiden, indtil en bank er forbundet.
 * Trin 1–2 (egen Enable Banking-app) springes over, hvis brugeren allerede har en (eller er ejeren med fælles opsætning).
 * Når .pem-filen er godkendt, sendes brugeren automatisk videre til bank-login (trin 3).
 * Ellers (forbundet, skjult eller ukendt status) vises `fallback` – den almindelige tjekliste.
 */
export function BankSetupGuide({ fallback = null }: { fallback?: ReactNode }) {
  const { state } = useFinance();
  const { server } = useServices();
  const status = useResource((s) => s.server.credentialsStatus());
  const banks = useResource((s) => s.server.banks().catch(() => ["Nordea"]));
  const act = useAction();
  const [bank, setBank] = useState("Nordea");
  const [hidden, setHidden] = useState(() => { try { return localStorage.getItem(privateKey(HIDE_KEY)) === "1"; } catch { return false; } });

  const connected = (state.data?.accounts ?? []).some((a) => a.connected);
  const st = status.data;
  if (connected || hidden || !st) return <>{fallback}</>;
  const needsApp = !st.own && !(st.owner && st.available);
  const connect = () => act.run(async () => { location.href = await server.startBank(bank); return true; });

  return (
    <Card title="Kom i gang: forbind din bank" className="mb-4"
      action={<button type="button" aria-label="Skjul vejledningen" className="rounded-lg p-1 text-muted-foreground hover:bg-accent"
        onClick={() => { try { localStorage.setItem(privateKey(HIDE_KEY), "1"); } catch { /* ok */ } setHidden(true); }}><X size={16} /></button>}>
      <p className="mb-4 text-sm text-muted-foreground">
        {needsApp ? "Tre trin, ca. 5 minutter. Banken giver kun læseadgang, ingen kan flytte penge." : "Ét trin: log ind med MitID hos banken. Kun læseadgang."}
      </p>
      <ol className="grid gap-5">
        {needsApp && <AppSteps onSaved={() => { void status.reload(); void connect(); }} />}
        <Step n={needsApp ? 3 : 1} title="Forbind banken med MitID">
          <div className="flex flex-wrap gap-2">
            <Select value={bank} onChange={(e) => setBank(e.target.value)} aria-label="Bank" className="w-auto flex-1">
              {(banks.data ?? ["Nordea"]).map((b) => <option key={b}>{b}</option>)}
            </Select>
            <Button variant="primary" icon={<Landmark size={16} />} disabled={act.busy || needsApp} onClick={() => void connect()}>
              {act.busy ? "Sender dig videre …" : "Forbind"}
            </Button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {needsApp ? "Starter af sig selv, når filen er godkendt. " : ""}Bagefter hentes dine posteringer og sorteres automatisk.
          </p>
          {act.error && <p role="alert" className="mt-2 text-sm text-destructive">{act.error}</p>}
        </Step>
      </ol>
    </Card>
  );
}
