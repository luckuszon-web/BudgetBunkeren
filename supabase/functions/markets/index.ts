// Markedstal fra FRED (USA: Fed-rente, inflation, statsrente, aktieindeks + Nasdaq Denmark).
// Kun for indloggede brugere og kun de faste serier i FRED_SERIES. Ingen personlige data indgår.
// {action:"housem2", areas, types} = kvadratmeterpriser fra Finans Danmark (kun områdekoder sendes).
import { cors, json, userFromRequest } from "../_shared/common.ts";
import { FRED_SERIES, fredFrom, fredUrl, parseFredCsv } from "../_shared/fred.ts";
import { FD_TYPES, fetchM2, validFdArea } from "../_shared/house-m2.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (!(await userFromRequest(req))) return json({ error: "Log ind igen." }, 401);
  const body = await req.json().catch(() => ({})) as { action?: string; areas?: unknown; types?: unknown };
  if (body.action === "housem2") {
    const areas = Array.isArray(body.areas) ? [...new Set(body.areas.filter(validFdArea))].slice(0, 12) : [];
    const types = Array.isArray(body.types) ? FD_TYPES.filter((t) => (body.types as unknown[]).includes(t)) : [];
    if (!areas.length || !types.length) return json({ error: "Vælg område og boligtype." }, 400);
    try { return json({ series: await fetchM2(areas, types) }); } catch { return json({ error: "Kvadratmeterpriserne kunne ikke hentes lige nu." }, 502); }
  }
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
