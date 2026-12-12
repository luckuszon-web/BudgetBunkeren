// Markedstal fra FRED (USA: Fed-rente, inflation, statsrente, aktieindeks + Nasdaq Denmark).
// Kun for indloggede brugere og kun de faste serier i FRED_SERIES. Ingen personlige data indgår.
import { cors, json, userFromRequest } from "../_shared/common.ts";
import { FRED_SERIES, fredFrom, fredUrl, parseFredCsv } from "../_shared/fred.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (!(await userFromRequest(req))) return json({ error: "Log ind igen." }, 401);
  const from = fredFrom(new Date());
  const entries = await Promise.all(Object.entries(FRED_SERIES).map(async ([key, spec]) => {
    try {
      const res = await fetch(fredUrl(spec, from), { signal: AbortSignal.timeout(15000) });
      if (!res.ok) return [key, []] as const;
      return [key, parseFredCsv(await res.text())] as const;
    } catch { return [key, []] as const; }
  }));
  return json({ series: Object.fromEntries(entries) });
});
