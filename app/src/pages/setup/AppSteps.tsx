import { useState, type DragEvent, type ReactNode } from "react";
import { ExternalLink, Upload } from "lucide-react";
import { Input, Label } from "@/components/ui/Field";
import { useAction, useServices } from "@/features/services-context";
import { appIdFromFileName, EB_SIGN_IN, ebFields, siteRoot } from "@/lib/bank-setup";
import { CopyRow } from "./CopyRow";

export function Step({ n, title, done, children }: { n: number; title: string; done?: boolean; children?: ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-semibold ${done ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{done ? "✓" : n}</span>
      <div className="min-w-0 flex-1 pb-1">
        <p className="font-medium">{title}</p>
        {children && <div className="mt-2 text-sm">{children}</div>}
      </div>
    </li>
  );
}

/**
 * Trin 1–2: opret egen Enable Banking-app (felter med Kopiér-knapper) og læg .pem-filen ind.
 * Application ID aflæses af filnavnet, og filen gemmes, så snart den er valgt. Filen læses kun lokalt og sendes direkte til serveren.
 */
export function AppSteps({ onSaved }: { onSaved: () => void }) {
  const { server } = useServices();
  const act = useAction();
  const [pem, setPem] = useState<{ name: string; text: string } | null>(null);
  const [manualId, setManualId] = useState("");
  const [over, setOver] = useState(false);

  async function save(text: string, appId: string) {
    if (await act.run(async () => { await server.saveCredentials(appId, text); return true; })) onSaved();
  }
  async function pick(file: File | undefined) {
    if (!file) return;
    if (file.size > 20000) return act.setError("Filen er for stor til at være en .pem-nøgle.");
    const text = await file.text();
    setPem({ name: file.name, text });
    const id = appIdFromFileName(file.name);
    if (id) await save(text, id);
    else act.setError("Filnavnet ligner ikke et Application ID. Indsæt ID'et fra Enable Banking herunder.");
  }
  const drop = (e: DragEvent) => { e.preventDefault(); setOver(false); void pick(e.dataTransfer.files?.[0]); };

  return (
    <>
      <Step n={1} title="Opret din gratis app hos Enable Banking">
        <ol className="grid list-decimal gap-1 pl-4 text-muted-foreground">
          <li>Log ind med din e-mail (du får et link).</li>
          <li>Vælg <b className="text-foreground">API applications</b> → ny app → <b className="text-foreground">Production</b>, og lad browseren lave nøglen.</li>
          <li>Kopiér felterne herunder ind én ad gangen. E-mail: din egen.</li>
          <li>Tryk <b className="text-foreground">Register</b>. En .pem-fil hentes ned.</li>
          <li>Tryk <b className="text-foreground">Activate by linking accounts</b> og log ind med MitID.</li>
        </ol>
        <a href={EB_SIGN_IN} target="_blank" rel="noopener noreferrer"
          className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-lg bg-accent px-3.5 text-sm font-medium text-accent-foreground hover:opacity-90">
          <ExternalLink size={16} /> Åbn Enable Banking
        </a>
        <ul className="mt-3 divide-y divide-border rounded-xl border border-border px-3">
          {ebFields(siteRoot(location)).map((f) => <CopyRow key={f.label} label={f.label} value={f.value} />)}
        </ul>
      </Step>
      <Step n={2} title="Læg .pem-filen ind">
        <label onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}
          className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border border-dashed px-3 py-5 text-center ${over ? "border-primary bg-accent" : "border-border hover:bg-accent"}`}>
          <input type="file" accept=".pem,application/x-pem-file,text/plain" className="sr-only" aria-label=".pem-fil"
            onChange={(e) => void pick(e.target.files?.[0])} />
          <Upload size={20} className="text-primary" />
          <span className="font-medium">{act.busy ? "Tjekker hos Enable Banking …" : pem ? pem.name : "Vælg filen, eller træk den herind"}</span>
          <span className="text-xs text-muted-foreground">Den ligger typisk i Overførsler. Vi finder selv dit Application ID.</span>
        </label>
        {pem && !appIdFromFileName(pem.name) && (
          <form className="mt-3 grid gap-2" onSubmit={(e) => { e.preventDefault(); void save(pem.text, manualId); }}>
            <Label text="Application ID"><Input value={manualId} onChange={(e) => setManualId(e.target.value)} autoComplete="off" placeholder="1a2b3c4d-…" required /></Label>
            <button type="submit" disabled={act.busy} className="min-h-10 rounded-lg bg-primary px-3.5 text-sm font-medium text-primary-foreground disabled:opacity-40">Gem</button>
          </form>
        )}
        {act.error && <p role="alert" className="mt-2 text-sm text-destructive">{act.error}</p>}
      </Step>
    </>
  );
}
