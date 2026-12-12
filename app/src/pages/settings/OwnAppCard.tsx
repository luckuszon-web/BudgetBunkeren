import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { AppSteps } from "@/pages/setup/AppSteps";
import { useAction, useResource, useServices } from "@/features/services-context";

/**
 * Egen Enable Banking-app (Application ID + .pem-fil). Filen læses kun lokalt og sendes direkte til serveren,
 * der gemmer den krypteret – den gemmes aldrig i browseren.
 */
export function OwnAppCard() {
  const { server } = useServices();
  const status = useResource((s) => s.server.credentialsStatus());
  const act = useAction();
  const st = status.data;

  return (
    <Card title="Egen Enable Banking-app">
      {status.error && <p className="text-sm text-warning">Kunne ikke hente status: {status.error}</p>}
      {st?.own ? (
        <>
          <p className="text-sm">Du bruger din egen app <span className="font-mono text-xs">{st.app_id}</span>.</p>
          <Button variant="danger" className="mt-3" disabled={act.busy} onClick={async () => {
            if (confirm("Fjern din egen app? Så bruges appens fælles opsætning (kun ejeren).") && (await act.run(async () => { await server.removeCredentials(); return true; }))) void status.reload();
          }}>Fjern</Button>
        </>
      ) : (
        <>
          <p className="mb-3 text-sm text-muted-foreground">
            {st && !st.owner ? "Du skal bruge din egen gratis Enable Banking-app for at forbinde din bank. " : ""}
            Opret en app hos Enable Banking, og læg den .pem-fil ind, du får.
          </p>
          <ol className="grid gap-5"><AppSteps onSaved={() => void status.reload()} /></ol>
        </>
      )}
      {act.error && <p role="alert" className="mt-2 text-sm text-destructive">{act.error}</p>}
    </Card>
  );
}
