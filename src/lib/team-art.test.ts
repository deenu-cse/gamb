import { describe, expect, it } from "vitest";
import { logoAt, matchColors, teamColor } from "./team-art";

describe("logoAt", () => {
  it("asks the provider for a sharper logo", () => {
    expect(logoAt("https://g.cricapi.com/iapi/1.webp?w=48", 46)).toBe("https://g.cricapi.com/iapi/1.webp?w=128");
    expect(logoAt("https://g.cricapi.com/iapi/1.webp?w=48", 66)).toBe("https://g.cricapi.com/iapi/1.webp?w=256");
  });

  it("stops at the largest width", () => {
    expect(logoAt("https://g.cricapi.com/iapi/1.webp?w=48", 900)).toBe("https://g.cricapi.com/iapi/1.webp?w=512");
  });

  it("leaves other image links alone", () => {
    expect(logoAt("https://example.com/logo.png", 66)).toBe("https://example.com/logo.png");
  });
});

describe("team colours", () => {
  it("keeps one colour per team", () => {
    expect(teamColor("india")).toBe(teamColor("india"));
  });

  it("never gives both sides of a poster the same colour", () => {
    const [a, b] = matchColors("india", "india");
    expect(a).not.toBe(b);
  });
});
