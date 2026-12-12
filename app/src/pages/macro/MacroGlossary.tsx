import { GLOSSARY } from "@/features/macro-chain";

/** Korte forklaringer på begreberne. */
export function MacroGlossary() {
  return (
    <div className="divide-y divide-border rounded-2xl border border-border bg-card">
      {GLOSSARY.map(([term, text]) => (
        <details key={term} className="group px-3 py-2.5">
          <summary className="cursor-pointer list-none text-sm font-medium marker:hidden">{term}</summary>
          <p className="mt-1 text-sm text-muted-foreground">{text}</p>
        </details>
      ))}
    </div>
  );
}
