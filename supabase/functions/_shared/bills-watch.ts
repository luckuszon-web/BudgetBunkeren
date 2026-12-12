// Vagt over faste regninger (kører efter hver bankhentning): prisstigning, ny fast trækning og regning der udebliver.
// Rene funktioner uden Deno/Supabase, så de kan testes i appens testsuite.

export interface Row { id: string | number; booking_date: string; amount: number | string; description: string; counterparty?: string | null }
export interface Alert { title: string; body: string; tag: string; key: string }

const MONTH_WORD = /^(januar|februar|marts|april|maj|juni|juli|august|september|oktober|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|okt|nov|dec|md|mdr|måned|maaned)$/;
/** Samme nøgle som appens recurringKey: modtager uden tal, referencer og månedsnavne, højst 3 ord. */
export const billKey = (r: Pick<Row, "description" | "counterparty">): string =>
  (r.counterparty || r.description).toLowerCase().replace(/[0-9*#.,:/-]+/g, " ").replace(/\s+/g, " ").trim().split(" ").filter((w) => w && !MONTH_WORD.test(w)).slice(0, 3).join(" ");
const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
const kr = (n: number) => `${Math.round(n).toLocaleString("da-DK")} kr.`;
const nice = (r: Row) => { const s = (r.counterparty || r.description).trim(); return s.length > 40 ? `${s.slice(0, 40)}…` : s; };

/**
 * history = udgifter de seneste ~130 dage (inkl. de nye), fresh = id'er hentet i denne kørsel, sent = nøgler der allerede er sendt.
 * Månedlig = mindst 3 betalinger med 25–35 dages mellemrum og næsten samme beløb (±20 %).
 */
export function billAlerts(history: readonly Row[], freshIds: ReadonlySet<string>, today: string, sent: ReadonlySet<string>): Alert[] {
  const by = new Map<string, Row[]>();
  for (const r of history) { if (Number(r.amount) >= 0) continue; const k = billKey(r); if (k) by.set(k, [...(by.get(k) ?? []), r]); }
  const out: Alert[] = [];
  for (const [k, list] of by) {
    const s = [...list].sort((a, b) => a.booking_date.localeCompare(b.booking_date));
    const last = s.at(-1)!, amt = (r: Row) => -Number(r.amount);
    const gaps = s.slice(1).map((r, i) => days(s[i]!.booking_date, r.booking_date));
    const steady = (rows: Row[]) => { const m = amt(rows[0]!); return rows.every((r) => Math.abs(amt(r) - m) <= m * 0.2); };
    const monthly = s.length >= 3 && gaps.every((g) => g >= 25 && g <= 35);
    // 1) Prisstigning: ny betaling ≥ 5 kr. og ≥ 3 % dyrere end den forrige på en månedlig regning
    if (monthly && freshIds.has(String(last.id))) {
      const prev = s.at(-2)!, up = amt(last) - amt(prev);
      const key = `up:${k}:${last.booking_date.slice(0, 7)}`;
      if (up >= 5 && up / amt(prev) >= 0.03 && steady(s.slice(0, -1)) && !sent.has(key))
        out.push({ key, tag: key, title: `${nice(last)} er steget`, body: `${kr(amt(prev))} → ${kr(amt(last))} (+${kr(up)} om måneden, ${kr(up * 12)} om året).` });
    }
    // 2) Ny fast trækning: præcis 2 betalinger, 25–35 dage imellem, samme beløb (±5 %), den nye er lige kommet
    if (s.length === 2 && freshIds.has(String(last.id)) && gaps[0]! >= 25 && gaps[0]! <= 35 && Math.abs(amt(last) - amt(s[0]!)) <= amt(s[0]!) * 0.05 && amt(last) >= 20) {
      const key = `new:${k}`;
      if (!sent.has(key)) out.push({ key, tag: key, title: "Nyt fast træk?", body: `${nice(last)} har trukket ${kr(amt(last))} to måneder i træk. Er det et abonnement, du vil beholde?` });
    }
    // 3) Udebliver: månedlig regning, hvor der er gået > 40 dage siden sidste betaling (og < 70 – ellers er den nok opsagt)
    const since = days(last.booking_date, today);
    if (monthly && steady(s) && since > 40 && since < 70) {
      const key = `miss:${k}:${last.booking_date.slice(0, 7)}`;
      if (!sent.has(key)) out.push({ key, tag: key, title: "Mangler en regning?", body: `${nice(last)} (${kr(amt(last))}) plejer at komme hver måned, men er ikke trukket siden ${last.booking_date.slice(8, 10)}/${last.booking_date.slice(5, 7)}.` });
    }
  }
  return out;
}
