import { describe, expect, it } from "vitest";
import { market, selection } from "@/test/utils";
import { compactAmount, fancyRow, fancyTitle, LADDER, liabilityFor, noRateOf, priceText, profitFor, rateOf, runRange, startLabel, stepOdds } from "./exchange";

describe("odds ladder", () => {
  it("matches the backend ladder's ends and steps", () => {
    expect(LADDER[0]).toBe(101);
    expect(LADDER.at(-1)).toBe(10_000);
    expect(stepOdds(185, 1)).toBe(186);
    expect(stepOdds(200, 1)).toBe(202);
    expect(stepOdds(202, -1)).toBe(200);
    expect(stepOdds(1000, 1)).toBe(1050);
  });

  it("stays inside 1.01–100 and snaps an off-ladder price", () => {
    expect(stepOdds(101, -1)).toBe(101);
    expect(stepOdds(10_000, 1)).toBe(10_000);
    expect(stepOdds(203, 1)).toBe(204);
    expect(stepOdds(203, -1)).toBe(202);
  });
});

describe("back and lay amounts", () => {
  it("backs win odds − 1 and risk the stake", () => {
    expect(profitFor("BACK", 100_00, 250)).toBe(150_00);
    expect(liabilityFor("BACK", 100_00, 250)).toBe(100_00);
  });

  it("lays win the stake and risk odds − 1, like the server", () => {
    expect(profitFor("LAY", 100_00, 250)).toBe(100_00);
    expect(liabilityFor("LAY", 100_00, 250)).toBe(150_00);
    expect(liabilityFor("LAY", 1, 101)).toBe(1);
  });
});

describe("display", () => {
  it("writes prices the exchange way", () => {
    expect(priceText(116)).toBe("1.16");
    expect(priceText(820)).toBe("8.2");
    expect(priceText(3600)).toBe("36");
    expect(rateOf(190)).toBe(90);
  });

  it("shortens limits", () => {
    expect(compactAmount(950_00)).toBe("950");
    expect(compactAmount(25_000_00)).toBe("25k");
    expect(compactAmount(2_500_00)).toBe("2.5k");
  });

  it("labels start times by day", () => {
    const now = new Date(2026, 10, 30, 9, 0);
    expect(startLabel(new Date(2026, 10, 30, 16, 30).toISOString(), now)).toBe("Today 16:30");
    expect(startLabel(new Date(2026, 11, 1, 20, 0).toISOString(), now)).toBe("Tomorrow 20:00");
    expect(startLabel(new Date(2026, 11, 2, 13, 45).toISOString(), now)).toBe("02/12/2026 13:45");
  });
});

describe("sessions", () => {
  const line = (over: Partial<ReturnType<typeof market>> = {}) =>
    market({
      type: "SESSION_RUNS", name: "Qatar Overs 1–6 Runs", lineX10: 675, line: "67.5",
      selections: [selection({ id: "yes", name: "Yes", odds: 190, layOdds: null }), selection({ id: "no", name: "No", odds: 210, layOdds: null })],
      ...over,
    });

  it("shows a 67.5 line as run 68, Yes for 68 or more and No below it", () => {
    const row = fancyRow(line())!;
    expect([row.noRun, row.yesRun]).toEqual([68, 68]);
    expect([row.noLine, row.yesLine]).toEqual([675, 675]);
    expect(row.yes.id).toBe("yes");
    expect(row.no.id).toBe("no");
  });

  it("reads each side's own line: No 165 under 164.5, Yes 166 over 165.5", () => {
    const row = fancyRow(
      line({
        lineX10: 1655,
        selections: [
          selection({ id: "no", name: "No", odds: 200, layOdds: null, lineX10: 1645 }),
          selection({ id: "yes", name: "Yes", odds: 200, layOdds: null, lineX10: 1655 }),
        ],
      }),
    )!;
    expect([row.noRun, row.yesRun]).toEqual([165, 166]);
    expect([row.noLine, row.yesLine]).toEqual([1645, 1655]);
  });

  it("writes rates the exchange way: even money is 100 on both sides", () => {
    expect(rateOf(200)).toBe(100);
    expect(noRateOf(200)).toBe(100);
    expect(noRateOf(210)).toBe(91);
    expect(noRateOf(190)).toBe(111);
  });

  it("labels run-position ranges", () => {
    expect(runRange(0, 163)).toBe("Up to 163");
    expect(runRange(164, 164)).toBe("164");
    expect(runRange(164, 167)).toBe("164–167");
    expect(runRange(168, null)).toBe("168+");
  });

  it("reads Over and Under markets the same way", () => {
    const row = fancyRow(line({ type: "INNINGS_TOTAL", selections: [selection({ id: "o", name: "Over" }), selection({ id: "u", name: "Under" })] }))!;
    expect([row.yes.id, row.no.id]).toEqual(["o", "u"]);
  });

  it("is not a session without a line or a Yes/No pair", () => {
    expect(fancyRow(line({ lineX10: null }))).toBeNull();
    expect(fancyRow(market())).toBeNull();
  });

  it("titles sessions the exchange way", () => {
    const short = (n: string) => (n === "Qatar" ? "QAT" : n);
    expect(fancyTitle({ type: "SESSION_RUNS", name: "Qatar Overs 1–6 Runs" }, short)).toBe("6 Over Runs QAT");
    expect(fancyTitle({ type: "NEXT_OVER_RUNS", name: "Qatar Over 3 Runs" }, short)).toBe("Only 3 Over Runs QAT");
    expect(fancyTitle({ type: "FALL_OF_NEXT_WICKET", name: "Qatar Fall of 2nd Wicket (runs)" }, short)).toBe("Fall of 2nd Wkt Runs QAT");
    expect(fancyTitle({ type: "PLAYER_RUNS", name: "Owais Ahmed Runs (Qatar)" }, short)).toBe("Owais Ahmed Runs");
    expect(fancyTitle({ type: "CUSTOM", name: "Most sixes" }, short)).toBe("Most sixes");
  });
});
