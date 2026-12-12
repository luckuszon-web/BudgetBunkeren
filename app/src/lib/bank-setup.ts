/**
 * Hjælpere til opsætning af brugerens egen Enable Banking-app (rene funktioner).
 * .pem-filen, Enable Banking giver, hedder det samme som appens Application ID – så ID'et kan aflæses af filnavnet.
 */

/** Application ID fra filnavnet, fx "1a2b3c4d-…-….pem" → "1a2b3c4d-…". Null, hvis navnet ikke ligner et ID. */
export function appIdFromFileName(name: string): string | null {
  const base = name.trim().replace(/\s*\(\d+\)(?=\.[a-z]+$)/i, "").replace(/\.(pem|txt|key)$/i, "");
  const uuid = base.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
  if (uuid) return uuid[0].toLowerCase();
  return /^[0-9a-f-]{8,64}$/i.test(base) ? base.toLowerCase() : null;
}

/** Sidens rod (dér banken sender brugeren tilbage til), fx "https://x.github.io/BudgetBunkeren/". */
export function siteRoot(loc: { origin: string; pathname: string }): string {
  return loc.origin + loc.pathname.replace(/ny\/.*$/, "").replace(/[^/]*$/, "");
}

export interface EbField { label: string; value: string; hint?: string }

/** Felterne i Enable Bankings formular "Register new application", i samme rækkefølge. */
export function ebFields(root: string): EbField[] {
  return [
    { label: "Application name", value: "BudgetBunkeren" },
    { label: "Allowed redirect URLs", value: root },
    { label: "Application description", value: "Privat overblik over egen økonomi" },
    { label: "Privacy URL", value: root + "privatliv.html" },
    { label: "Terms URL", value: root + "vilkaar.html" },
  ];
}

export const EB_SIGN_IN = "https://enablebanking.com/sign-in/";
