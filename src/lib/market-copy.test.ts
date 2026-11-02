import { describe, expect, it } from "vitest";
import type { Market } from "./api/types";
import { marketQuestion, optionLabel, popularMarkets } from "./market-copy";

const market = (type: string, name: string, line: string | null = null) => ({ type, name, line });
const listed = (id: string, type: string, group: Market["group"], sortOrder: number) => ({ id, type, group, sortOrder }) as Market;

describe("popularMarkets", () => {
  it("leads with who wins, then one question of each easy kind", () => {
    const active = [
      listed("over2", "NEXT_OVER_RUNS", "OVER", 21),
      listed("over1", "NEXT_OVER_RUNS", "OVER", 20),
      listed("top", "TOP_BATSMAN", "PLAYERS", 60),
      listed("total", "INNINGS_TOTAL", "INNINGS", 10),
      listed("win", "MATCH_WINNER", "MAIN", 1),
    ];
    expect(popularMarkets(active).map((m) => m.id)).toEqual(["win", "over1", "total"]);
  });

  it("still shows something when only unusual markets are left", () => {
    const active = [listed("top", "TOP_BATSMAN", "PLAYERS", 60), listed("fun", "OPENING_PARTNERSHIP", "SPECIALS", 70)];
    expect(popularMarkets(active).map((m) => m.id)).toEqual(["top", "fun"]);
  });
});

describe("marketQuestion", () => {
  it.each([
    [market("MATCH_WINNER", "Match Winner"), "Who will win the match?"],
    [market("TOSS_WINNER", "Toss Winner"), "Who will win the toss?"],
    [market("INNINGS_TOTAL", "1st Innings Total Runs"), "How many runs in the 1st innings?"],
    [market("SESSION_RUNS", "1st Innings Overs 1–6 Runs"), "Runs in the 1st innings after 6 overs?"],
    [market("INNINGS_TOTAL", "Qatar Total Runs"), "How many runs will Qatar score?"],
    [market("SESSION_RUNS", "Qatar Overs 1–20 Runs"), "Qatar runs after 20 overs?"],
    [market("NEXT_OVER_RUNS", "Bhutan Over 2 Runs"), "How many runs will Bhutan score in over 2?"],
    [market("FALL_OF_NEXT_WICKET", "Bhutan Fall of 1st Wicket (runs)"), "Bhutan score when wicket no. 1 falls?"],
    [market("DISMISSAL_METHOD", "South Africa Method of 3rd Dismissal"), "How will South Africa lose wicket no. 3?"],
    [market("TOP_BATSMAN", "Top Batsman — Bhutan"), "Who will score the most runs for Bhutan?"],
    [market("TOP_BOWLER", "Top Bowler — New Zealand"), "Who will take the most wickets for New Zealand?"],
    [market("PLAYER_RUNS", "Anand Mongar Runs (Bhutan)"), "How many runs will Anand Mongar score?"],
  ])("rewrites %o", (m, expected) => {
    expect(marketQuestion(m)).toBe(expected);
  });

  it("keeps an admin's custom market name as written", () => {
    expect(marketQuestion(market("CUSTOM", "Most sixes in the match"))).toBe("Most sixes in the match");
  });

  it("falls back to the original name when the format is unexpected", () => {
    expect(marketQuestion(market("NEXT_OVER_RUNS", "Something new"))).toBe("Something new");
  });
});

describe("optionLabel", () => {
  it("turns over and under into plain run counts that can't both win", () => {
    const m = market("INNINGS_TOTAL", "1st Innings Total Runs", "145.5");
    expect(optionLabel(m, "Over")).toBe("146 or more");
    expect(optionLabel(m, "Under")).toBe("145 or less");
  });

  it("matches the settlement rule for yes and no on a session", () => {
    const m = market("SESSION_RUNS", "1st Innings Overs 1–6 Runs", "54.5");
    expect(optionLabel(m, "Yes")).toBe("55 or more");
    expect(optionLabel(m, "No")).toBe("54 or less");
  });

  it("stays exact on a whole-number line", () => {
    const m = market("CUSTOM", "Runs", "150.0");
    expect(optionLabel(m, "Over")).toBe("More than 150");
  });

  it("leaves team and player names alone", () => {
    expect(optionLabel(market("MATCH_WINNER", "Match Winner"), "Bhutan")).toBe("Bhutan");
  });

  it("shortens the long dismissal option", () => {
    expect(optionLabel(market("DISMISSAL_METHOD", "x"), "Other (stumped, hit wicket…)")).toBe("Other way");
  });
});
