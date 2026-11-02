import { describe, expect, it } from "vitest";
import { comboOdds, countdown, formatOdds, formatTokens, parseTokens, potentialReturn } from "./format";

describe("tokens", () => {
  it("formats integer units without float maths", () => {
    expect(formatTokens(123_450)).toBe("1,234.50");
    expect(formatTokens(100_000)).toBe("1,000");
    expect(formatTokens(-1_905)).toBe("−19.05");
    expect(formatTokens(500, { sign: true })).toBe("+5");
    expect(formatTokens(1_250_000_00, { compact: true })).toBe("1250k");
  });
  it("parses what users type into exact units", () => {
    expect(parseTokens("12.5")).toBe(1250);
    expect(parseTokens("0.07")).toBe(7); // 0.07 * 100 = 7.000000000000001 in floats
    expect(parseTokens("1,000")).toBe(100_000);
    expect(parseTokens("10.123")).toBeNull();
    expect(parseTokens("-5")).toBeNull();
    expect(parseTokens("abc")).toBeNull();
  });
});

describe("odds formats", () => {
  it("converts exactly", () => {
    expect(formatOdds(185)).toBe("1.85");
    expect(formatOdds(185, "fractional")).toBe("17/20");
    expect(formatOdds(250, "fractional")).toBe("3/2");
    expect(formatOdds(250, "american")).toBe("+150");
    expect(formatOdds(185, "american")).toBe("−118");
    expect(formatOdds(200, "american")).toBe("+100");
  });
});

describe("bet maths mirrors the backend", () => {
  it("rounds down", () => {
    expect(potentialReturn(333, 133)).toBe(442);
    expect(comboOdds([185, 210, 133])).toBe(516);
    expect(comboOdds([10_000, 10_000, 10_000])).toBe(100_000);
  });
});

describe("countdown", () => {
  it("picks sensible units", () => {
    expect(countdown(0)).toBe("now");
    expect(countdown(65_000)).toBe("1m 05s");
    expect(countdown(3 * 3600_000 + 12 * 60_000)).toBe("3h 12m");
    expect(countdown(2 * 86_400_000 + 4 * 3600_000)).toBe("2d 4h");
  });
});
