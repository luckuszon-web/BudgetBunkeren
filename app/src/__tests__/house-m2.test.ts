import { describe, expect, it } from "vitest";
import { m2FormBody, parsePeriods, parsePx, queryFile } from "../../../supabase/functions/_shared/house-m2.ts";
import { createMacroRepository, quarterYoy } from "@/services/macro-repository";
import { FD_TYPE, KOMMUNER, areaName, fdArea, isKommune, validArea } from "@/features/house-prices";

const PX = `CHARSET="ANSI";
MATRIX="BM010";
TITLE="Ejendomspriser på boligmarkedet efter priser på realiserede handler,"
"ejendomskategori, område og tid";
STUB="priser på realiserede handler","ejendomskategori","område";
HEADING="tid";
VALUES("område")="København","Ærø","Læsø";
CODES("priser på realiserede handler")="REAL";
CODES("ejendomskategori")="2";
CODES("område")="101","492","825";
CODES("tid")="2016K1","2025K2","2026K2";
DECIMALS=0;
DATA=
32384 60503 75120 
".." 0 0 
".." ".." 7011;
`;

describe("kvadratmeterpriser fra Finans Danmark", () => {
  it("læser PC-Axis-filen og springer manglende kvartaler over", () => {
    expect(parsePx(PX)).toEqual({
      "101|2": [{ p: "2016K1", v: 32384 }, { p: "2025K2", v: 60503 }, { p: "2026K2", v: 75120 }],
      "825|2": [{ p: "2026K2", v: 7011 }],
    });
    expect(parsePx("noget andet")).toEqual({});
  });
  it("finder kvartaler, formular og datafil", () => {
    const html = `<SELECT NAME="var4" size="9"><option value="2026K2">2026K2<option value="2026K1">2026K1<option value="2025K4">x</SELECT><select name="x"><option value="1999K1">`;
    expect(parsePeriods(html, 2)).toEqual(["2026K1", "2026K2"]);
    const body = new URLSearchParams(m2FormBody(["101", "00"], ["1"], ["2026K2"]));
    expect(body.getAll("var1")).toEqual(["101", "00"]);
    expect(body.get("var3")).toBe("REAL");
    expect(queryFile("...&Queryfile=2026121219BM010&PLanguage")).toBe("2026121219BM010");
  });
  it("kommuner og koder", () => {
    expect(KOMMUNER.length).toBe(98);
    expect(isKommune("751") && areaName("751")).toBe("Aarhus");
    expect(validArea("09") && validArea("101") && !validArea("999")).toBe(true);
    expect(fdArea("000")).toBe("00");
    expect(FD_TYPE["2103"]).toBe("2");
    expect(quarterYoy([{ p: "2025K2", v: 100 }, { p: "2026K1", v: 105 }, { p: "2026K2", v: 110 }])).toEqual([{ p: "2026K2", v: 10 }]);
  });
  it("kommune: kun m²-pris (via serveren) og stigning beregnet ud fra den", async () => {
    const calls: unknown[] = [];
    const fetchFn = (async () => { throw new Error("DST må ikke kaldes for kommuner"); }) as unknown as typeof fetch;
    const repo = createMacroRepository(fetchFn, null, () => Date.parse("2026-12-12"), undefined, async (a, t) => {
      calls.push([a, t]);
      return { series: { "751|1": [{ p: "2025K2", v: 28640 }, { p: "2026K2", v: 31243 }] } };
    });
    const d = await repo.house("751", "0111");
    expect(calls).toEqual([[["751"], ["1"]]]);
    expect(d.avg).toEqual([]);
    expect(d.m2.at(-1)).toEqual({ p: "2026K2", v: 31243 });
    expect(d.yoy).toEqual([{ p: "2026K2", v: 9.1 }]);
  });
});
