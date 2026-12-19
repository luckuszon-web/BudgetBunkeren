// AI-økonomisk rådgiver.
// Grundinstruktion: prompt.ts. Satser/pejlemærker/formler: knowledge.ts.
// Siden sender spørgsmålet + et sammendrag af din økonomi (tal pr. måned og kategori, faste udgifter, mål, formue)
// og de nyeste samfundstal. Desuden små opgaver (tasks.ts): mode "macro" (forklar samfundstallene), "names" (butiksnavne)
// "receipt" (læs et kvitteringsfoto → varelinjer med gruppe og kategori; billedet gemmes ikke)
// og "stock" (fuld aktieanalyse ud fra offentlige kurs-, regnskabs-, nyheds- og markedstal – stock-task.ts).
// Kun indloggede brugere kan kalde funktionen. API-nøglen ligger kun her (Supabase → Edge Functions → Secrets).
import Anthropic from "npm:@anthropic-ai/sdk";
import { cors, json, userFromRequest } from "../_shared/common.ts";
import { SYSTEM } from "./prompt.ts";
import { knowledgeFor } from "./knowledge.ts";
import { MACRO_SYSTEM, NAMES_SYSTEM, RECEIPT_SYSTEM, parseNames, receiptSchema } from "./tasks.ts";
import { STOCK_SYSTEM, stockSchema, stockSchemaBasic } from "./stock-task.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const user = await userFromRequest(req);
    if (!user) return json({ error: "Ikke logget ind" }, 401);
    const raw = await req.text();
    if (raw.length > 6_000_000) return json({ error: "Forespørgslen er for stor." }, 413);
    const body = JSON.parse(raw || "{}");
    if (body.mode !== "receipt" && raw.length > 200_000) return json({ error: "Forespørgslen er for stor." }, 413);
    // Sundhedstjek fra appen: er nøglen sat op? (kalder ikke AI'en)
    if (body.ping) return json({ ok: true, hasKey: !!Deno.env.get("ANTHROPIC_API_KEY") });
    if (!Deno.env.get("ANTHROPIC_API_KEY")) {
      return json({ error: "AI-rådgiveren er ikke slået til. Tilføj ANTHROPIC_API_KEY under Supabase → Edge Functions → Secrets." }, 400);
    }
    const client = new Anthropic();   // læser ANTHROPIC_API_KEY
    const model = Deno.env.get("ADVISOR_MODEL") ?? "claude-sonnet-5-5";
    const text = (r: Anthropic.Beta.BetaMessage) => r.content.filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text").map((b) => b.text).join("\n").trim();

    // "Forklar mig det" på Samfundsøkonomi: kun offentlige tal.
    if (body.mode === "macro") {
      const snap = JSON.stringify(body.snapshot ?? {});
      if (snap.length > 30_000) return json({ error: "For mange tal." }, 413);
      const r = await client.beta.messages.create({
        model, max_tokens: 4000, output_config: { effort: "medium" }, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
        system: [{ type: "text", text: MACRO_SYSTEM }],
        messages: [{ role: "user", content: "Tallene (JSON):\n" + snap + "\n\nForklar sammenhængene lige nu." }],
      });
      return json({ answer: r.stop_reason === "refusal" ? "" : text(r) });
    }
    // Pænere butiksnavne: kun butikstekster (ingen beløb eller datoer).
    if (body.mode === "names") {
      const items = (Array.isArray(body.items) ? body.items : []).slice(0, 150)
        .filter((x: { key?: unknown }) => typeof x?.key === "string")
        .map((x: { key: string; eksempler?: unknown; nu?: unknown }) => ({
          key: x.key.slice(0, 200), eksempler: (Array.isArray(x.eksempler) ? x.eksempler : []).slice(0, 3).map((e) => String(e).slice(0, 120)), nu: String(x.nu ?? "").slice(0, 60),
        }));
      if (!items.length) return json({ names: {} });
      const r = await client.beta.messages.create({
        model, max_tokens: 16000, output_config: { effort: "low" }, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
        system: [{ type: "text", text: NAMES_SYSTEM }],
        messages: [{ role: "user", content: JSON.stringify(items) }],
      });
      return json({ names: parseNames(text(r), new Set(items.map((i: { key: string }) => i.key))) });
    }

    // Fuld aktieanalyse: kun offentlige data om aktien og markedet. Tager ofte over et minut, så svaret streames:
    // et mellemrum hvert 8. sekund holder forbindelsen åben (ellers lukker proxyen efter ~100 s uden data), til sidst JSON.
    if (body.mode === "stock") {
      const data = JSON.stringify(body.data ?? {});
      if (data.length > 60_000) return json({ error: "For mange data." }, 413);
      const work = (async () => {
        try {
          const ask = (schema: { [k: string]: unknown }) => client.beta.messages.create({
            model, max_tokens: 16000, stream: false, output_config: { effort: "low", format: { type: "json_schema", schema } },
            betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
            system: [{ type: "text", text: STOCK_SYSTEM }],
            messages: [{ role: "user", content: "Data om aktien (JSON):\n" + data + "\n\nLav den samlede vurdering." }],
          });
          // Afviser tjenesten skemaet (fx "grammar is too large"), laves analysen uden alarmforslag i stedet for at fejle
          const r = await ask(stockSchema).catch((e) => {
            // Ethvert 400-svar (fx "grammar too large"/for komplekst skema) → prøv det mindre skema uden alarmer og scenarier
            if (e instanceof Anthropic.BadRequestError) { console.error("stock: fuldt skema afvist", e.message); return ask(stockSchemaBasic()); }
            throw e;
          });
          if (r.stop_reason === "refusal") return { error: "Analysen kunne ikke laves." };
          try { return { analysis: JSON.parse(text(r)) }; } catch { return { error: "Analysen blev ikke færdig. Prøv igen." }; }
        } catch (e) {
          console.error(e);
          if (e instanceof Anthropic.RateLimitError) return { error: "AI-tjenesten er travl lige nu. Prøv igen om lidt." };
          return { error: e instanceof Anthropic.APIError ? `AI-fejl (${e.status}): ${e.message}` : String(e instanceof Error ? e.message : e) };
        }
      })();
      const enc = new TextEncoder();
      const stream = new ReadableStream({
        async start(ctrl) {
          const beat = setInterval(() => { try { ctrl.enqueue(enc.encode(" ")); } catch { /* lukket */ } }, 8000);
          const result = await work;
          clearInterval(beat);
          ctrl.enqueue(enc.encode(JSON.stringify(result)));
          ctrl.close();
        },
      });
      return new Response(stream, { headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });
    }

    // Kvitteringsscanning: ét foto + navnene på brugerens udgiftskategorier.
    if (body.mode === "receipt") {
      const media = ["image/jpeg", "image/png", "image/webp"].includes(body.media) ? body.media : null;
      if (!media || typeof body.image !== "string" || !/^[A-Za-z0-9+/=]+$/.test(body.image)) return json({ error: "Mangler et billede." }, 400);
      const cats = (Array.isArray(body.categories) ? body.categories : []).slice(0, 120)
        .filter((c: { id?: unknown; name?: unknown }) => typeof c?.id === "string" && typeof c?.name === "string")
        .map((c: { id: string; name: string }) => ({ id: c.id.slice(0, 40), name: c.name.slice(0, 60) }));
      const r = await client.beta.messages.create({
        model, max_tokens: 16000, output_config: { effort: "medium", format: { type: "json_schema", schema: receiptSchema(cats.map((c: { id: string }) => c.id)) } },
        betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
        system: [{ type: "text", text: RECEIPT_SYSTEM }],
        messages: [{ role: "user", content: [
          { type: "image", source: { type: "base64", media_type: media, data: body.image } },
          { type: "text", text: "Brugerens kategorier (JSON):\n" + JSON.stringify(cats) },
        ] }],
      });
      if (r.stop_reason === "refusal") return json({ error: "Kvitteringen kunne ikke læses." }, 422);
      try { return json({ receipt: JSON.parse(text(r)) }); } catch { return json({ error: "Kvitteringen kunne ikke læses. Prøv et skarpere billede." }, 422); }
    }

    const history: { role: "user" | "assistant"; content: string }[] = (Array.isArray(body.messages) ? body.messages : [])
      .filter((m: { role?: string; content?: unknown }) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
      .slice(-12)
      .map((m: { role: "user" | "assistant"; content: string }) => ({ role: m.role, content: m.content.slice(0, 4000) }));
    if (!history.length || history[history.length - 1].role !== "user") return json({ error: "Mangler et spørgsmål." }, 400);

    // Kun relevante videnmoduler (skat, pejlemærker, formler) ud fra de seneste spørgsmål.
    const knowledge = knowledgeFor(history.filter((m) => m.role === "user").slice(-3).map((m) => m.content));
    const response = await client.beta.messages.create({
      model,
      max_tokens: 8000,
      output_config: { effort: "medium" },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: [
        { type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } },
        ...(knowledge ? [{ type: "text" as const, text: knowledge }] : []),
        { type: "text", text: "Brugerens økonomi (JSON):\n" + JSON.stringify(body.context ?? {}).slice(0, 150_000) },
      ],
      messages: history,
    });

    if (response.stop_reason === "refusal") {
      return json({ answer: "Det spørgsmål kan jeg desværre ikke svare på. Prøv at formulere det anderledes." });
    }
    const answer = text(response);
    return json({ answer: answer || "Jeg fik ikke noget svar. Prøv igen.", truncated: response.stop_reason === "max_tokens" });
  } catch (e) {
    console.error(e);
    if (e instanceof Anthropic.AuthenticationError) return json({ error: "ANTHROPIC_API_KEY er ugyldig." }, 500);
    if (e instanceof Anthropic.RateLimitError) return json({ error: "AI-tjenesten er travl lige nu. Prøv igen om lidt." }, 429);
    if (e instanceof Anthropic.APIError) return json({ error: `AI-fejl (${e.status}): ${e.message}` }, 502);
    return json({ error: String(e instanceof Error ? e.message : e) }, 500);
  }
});
