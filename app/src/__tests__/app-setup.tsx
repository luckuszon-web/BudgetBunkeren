import { render } from "@testing-library/react";
import { createLocalReceiptScans } from "@/services/receipt-scans-repository";
import { createStocksRepository } from "@/services/stocks-repository";
import { createLocalStockWatch } from "@/services/stock-watch-repository";
import type { ScanRow } from "@/services/stock-scan-repository";
import { createStockAnalysisRepository } from "@/services/stock-analysis-repository";
import { createMemoryHistory } from "@tanstack/react-router";
import { vi } from "vitest";
import { App } from "@/App";
import type { BootParams } from "@/lib/boot-params";
import { RepositoryError } from "@/services";
import { sampleData } from "@/features/__tests__/fixtures";
import macroFixture from "@/features/__tests__/macro-fixture.json";

window.scrollTo = (() => {}) as typeof window.scrollTo;
window.confirm = () => true;

/** Hele appen med falske services (ingen Supabase) og en hukommelses-historik. */
/** Testenes "i dag" er 16. nov. 2026 – også for de dele af appen, der læser uret direkte (kun Date forfalskes, ikke timere). */
vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-11-16T12:00:00") });

export function setup(path = "/", { signedIn = true, mfa = false, boot, sessions = [], data, serverPatch = {}, scanRows }: { scanRows?: ScanRow[]; signedIn?: boolean; mfa?: boolean; boot?: BootParams; serverPatch?: Record<string, unknown>; sessions?: { id: string; bank: string; valid_until: string }[]; data?: ReturnType<typeof sampleData> } = {}) {
  let user = signedIn ? { id: "me", email: "me@example.com" } : null;
  const auth = {
    currentUser: vi.fn(async () => user),
    signIn: vi.fn(async (e: string, p: string) => { if (p !== "rigtig") throw new RepositoryError("Forkert e-mail eller adgangskode.", "permission"); user = { id: "me", email: e }; return user; }),
    signOut: vi.fn(async () => { user = null; }),
    needsMfa: vi.fn(async () => mfa),
    verifyMfa: vi.fn(async (c: string) => { if (c !== "123456") throw new RepositoryError("Forkert kode – prøv igen.", "permission"); mfa = false; }),
    onChange: vi.fn(() => () => {}),
  };
  const repo = {
    fetchAllUserData: vi.fn(async () => data ?? sampleData()),
    loadCached: vi.fn(async () => null),
    saveTransaction: vi.fn(async () => {}),
    saveSplits: vi.fn(async (id: string, parts: { category_id: string; amount: number }[]) => parts.map((p, i) => ({ id: `s${i}`, transaction_id: id, ...p }))),
    saveCategory: vi.fn(async (d: { id?: string; name: string; kind: "expense"; monthly_budget?: number }) => ({ ...d, id: d.id ?? "77", monthly_budget: d.monthly_budget ?? 0 })),
    createRuleAndReclassify: vi.fn(async (_u: string, kw: string, cat: string) => ({ rule: { id: "r9", pattern: kw, category_id: cat, priority: 200 }, updated: 1 })),
    saveTransactionsBulk: vi.fn(async (ids: string[]) => ids.length),
    saveManualEntry: vi.fn(async (e: { pay_date: string; amount: number; direction: "in" | "out" }) => ({ id: "m1", category_id: null, note: null, ...e })),
    deleteTransaction: vi.fn(async () => {}),
    saveBillCadence: vi.fn(async () => {}),
    savePrefs: vi.fn(async () => {}),
  };
  const plan = {
    fetchPlan: vi.fn(async () => ({
      goals: [{ id: "g1", name: "Ferie", target_amount: 10000, saved_amount: 2000, monthly_amount: 1000 }],
      assets: [{ id: "a1", name: "Lønkonto", kind: "cash", value: 20000 }, { id: "a2", name: "Billån", kind: "loan", value: 5000, rate: 5, monthly_payment: 1000 }],
      history: [], challenges: [],
    })),
    saveGoal: vi.fn(async (g: object) => g), deleteGoal: vi.fn(), saveAsset: vi.fn(async (a: object) => a), deleteAsset: vi.fn(),
    saveChallenge: vi.fn(async (c: object) => ({ id: "c1", ...c })), deleteChallenge: vi.fn(),
  };
  let pot: unknown = null;
  const pots = { fetchPot: vi.fn(async () => pot), addItem: vi.fn(async () => {}), deleteItem: vi.fn(async () => {}) };
  const server = {
    potCreate: vi.fn(async () => { pot = { pot: { id: "1", name: "Hjemme", created_by: "me", owner_pct: 50 }, members: [{ user_id: "me", name: "Mig" }, { user_id: "p", name: "Partner" }],
      items: [{ id: "i1", user_id: "p", kind: "expense", item_date: "2026-11-10", amount: 1000, description: "Netto", category: "Dagligvarer" }] }; return {}; }),
    potDelete: vi.fn(), banks: vi.fn(async () => ["Nordea"]), startBank: vi.fn(), disconnect: vi.fn(), deleteAccounts: vi.fn(async () => 1),
    credentialsStatus: vi.fn(async () => ({ available: true, owner: true, own: false, app_id: null, since: null })), saveCredentials: vi.fn(),
    removeCredentials: vi.fn(), listInvites: vi.fn(async () => ({ owner: true, invites: [] })), createInvite: vi.fn(async () => "ABCDE-FGHJK"),
    advisor: vi.fn(async () => "Du har brugt **mere** på restaurant.\n- Spar på Wolt"), syncNow: vi.fn(async () => ({})), finishBank: vi.fn(async () => 2), register: vi.fn(async () => ({})), recategorize: vi.fn(async () => ({ result: { updated: 3 } })), advisorPing: vi.fn(),
    explainMacro: vi.fn(async () => "Renten er **2,1 %**, fordi ECB har hævet."),
    scanReceipt: vi.fn(async () => ({ store: "Netto", date: "2026-11-05", total: 1500, items: [
      { name: "Letmælk 1 l", amount: 1000, group: "Mejeri og æg", category_id: "1" },
      { name: "Opvaskemiddel", amount: 500, group: "Husholdning", category_id: "2" },
    ] })),
    aiNames: vi.fn(async (items: { key: string; nu: string }[]) => Object.fromEntries(items.slice(0, 2).map((i) => [i.key, `AI ${i.nu}`]))),
    pushKey: vi.fn(async () => "BPUBKEY"), pushTest: vi.fn(async () => 1), deleteAccount: vi.fn(async () => ({ ok: true })),
  };
  Object.assign(server, serverPatch);
  const settings = { subMarks: vi.fn(async () => ({})), markSub: vi.fn(async () => {}), sessions: vi.fn(async () => sessions), renameAccount: vi.fn(), setAccountHidden: vi.fn(), deleteCategory: vi.fn(async () => 2), deleteRule: vi.fn(),
    pushPrefs: vi.fn(async () => ({ salary: true, budget: true, unknown: true, digest: "off" })), setPushPrefs: vi.fn(async () => {}), savePushSubscription: vi.fn(async () => {}), deletePushSubscription: vi.fn(async () => {}) };
  const receipts = { list: vi.fn(async () => [{ path: "me/t1/1.jpg", url: "blob:kvittering", created: null }]), upload: vi.fn(async () => {}), remove: vi.fn(async () => {}) };
  const history = createMemoryHistory({ initialEntries: [path] });
  const authAll = Object.assign(auth, { userInfo: vi.fn(async () => ({ email: "me@example.com", lastSignIn: null })), mfaEnabled: vi.fn(async () => false),
    mfaEnroll: vi.fn(), mfaConfirm: vi.fn(), mfaDisable: vi.fn(), changePassword: vi.fn(async () => {}), resetPassword: vi.fn(async () => {}) });
  const macro = { cached: () => null, load: vi.fn(async () => macroFixture), house: vi.fn(async (area: string) => ({ fetchedAt: "2026-11-16T00:00:00Z", avg: [{ p: "2025K2", v: 2600000 }, { p: "2026K2", v: area === "01" ? 2900000 : 2700000 }], yoy: [{ p: "2025K2", v: 3 }, { p: "2026K2", v: area === "01" ? 12.5 : 4 }], m2: [{ p: "2025K2", v: 40000 }, { p: "2026K2", v: area === "01" ? 76054 : 44816 }] })) };
  const receiptScans = createLocalReceiptScans("test-scans");
  const stockWatch = createLocalStockWatch("test-watch");
  const stockScan = { list: vi.fn(async (): Promise<ScanRow[] | null> => scanRows ?? null) };
  // Falske kurser: Novo falder 40 % (signal), resten stiger roligt
  const fakeChart = (symbol: string) => {
    const n = 300, d = Array.from({ length: n }, (_, i) => new Date(Date.UTC(2025, 8, 1) + i * 864e5).toISOString().slice(0, 10));
    const c = d.map((_, i) => (symbol === "NOVO-B.CO" ? (i < 250 ? 400 + i * 0.4 : 500 - (i - 249) * 4) : 100 + i * 0.1));
    return { symbol, name: symbol === "NOVO-B.CO" ? "Novo Nordisk A/S" : symbol, currency: "DKK", exchange: "Copenhagen", price: c[n - 1]!, d, c };
  };
  const stocks = createStocksRepository(vi.fn(async (b: Record<string, unknown>) => (b.action === "search"
    ? { hits: [{ symbol: "VWS.CO", name: "Vestas Wind Systems A/S", exchange: "Copenhagen", type: "EQUITY" }] }
    : { charts: (b.symbols as string[]).map(fakeChart) })), null);
  const fundRow = (date: string, k: number) => ({ date, values: { revenue: 1000 * k, netIncome: 150 * k, ebit: 200 * k, ebitda: 260 * k, opCashFlow: 180 * k, fcf: 120 * k, debt: 300, cash: 200, currentAssets: 500, currentLiabilities: 400, equity: 900, shares: 10 } });
  const stockAnalysis = createStockAnalysisRepository(vi.fn(async () => ({
    fundamentals: { currency: "DKK", annual: [fundRow("2024-12-31", 1), fundRow("2025-12-31", 1.1)], quarterly: [], evEbitda: 12.5, evEbitdaDate: "2026-11-10" },
    news: [{ date: "2026-11-12", publisher: "Reuters", title: "Novo cuts outlook", link: "https://example.com/a" }], fx: null,
  })), vi.fn(async (raw: unknown) => { const d = raw as { eksisterende_alarmer?: { id: string }[] }; return {
    alerts: [
      { title: "Købszone", priority: "hoej", conds: [{ ind: "price", op: "between", value: 300, value2: 320 }], mode: "all", n: 1, tf: "daily", repeat: false, reason: "Tidligere støtte.", purpose: "Køb", caveat: "Fanger ikke nyheder.", expiresDays: 90 },
      { title: "Momentum vender", priority: "normal", conds: [{ ind: "rsi", op: "crossUp", value: 30, value2: 0 }, { ind: "macd", op: "bullishCross", value: 0, value2: 0 }], mode: "all", n: 2, tf: "daily", repeat: true, reason: "RSI og MACD.", purpose: "Trendskifte", caveat: "", expiresDays: 0 },
      { title: "Ugyldig", priority: "lav", conds: [{ ind: "price", op: "below", value: 0, value2: 0 }], mode: "all", n: 1, tf: "daily", repeat: false, reason: "", purpose: "", caveat: "", expiresDays: 0 },
    ],
    alertChanges: (d.eksisterende_alarmer ?? []).slice(0, 1).map((a) => ({ alertId: a.id, action: "juster", priority: "normal", conds: [{ ind: "price", op: "between", value: 280, value2: 300 }], mode: "all", n: 1, tf: "daily", reason: "Støtten er flyttet." })),
    recommendation: "Afvent", summary: "Stærk virksomhed i en teknisk nedtur.",
    areas: { regnskab: { score: 80, data: "god", text: "Høj overskudsgrad." }, nyheder: { score: 35, data: "begrænset", text: "Nedjusteret forventning." }, marked: { score: 50, data: "god", text: "Neutralt marked." }, vaerdi: { score: 30, data: "god", text: "Dyr i forhold til væksten." } },
    technical: "Nedtrend.", fundamental: "Solid.", shortTerm: "Usikkert.", longTerm: "Moderat.", risks: ["Konkurrence", "Priser", "Regulering"],
    buyZone: { low: 300, high: 320, text: "Ved tidligere støtte." }, confidence: { score: 6, text: "Rimelige data." },
    news: [{ title: "Novo cuts outlook", impact: "negativ", horizon: "lang", kind: "fakta" }], missing: ["Ordrebeholdning"],
    company: { about: "Dansk medicinalvirksomhed inden for diabetes og fedme.", strengths: ["Stærk forskning"], usp: ["Førende inden for GLP-1"], competitors: ["Eli Lilly", "Sanofi"] },
  }; }), localStorage);
  render(<App services={{ auth, repo, plan, pots, server, settings, receipts, receiptScans, macro, stocks, stockAnalysis, stockWatch, stockScan } as never} history={history} today={() => "2026-11-16"} boot={boot} />);
  return { auth: authAll, repo, plan, pots, server, settings, receipts, receiptScans, macro, stocks, stockAnalysis, stockWatch, stockScan };
}

