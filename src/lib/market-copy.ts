import type { Market, MarketGroup } from "./api/types";

/** Everything needed to word a market. Bets carry these too, so history reads the same as the live screen. */
export interface MarketWording {
  type: string;
  name: string;
  line: string | null;
}

/** Tabs on the match screen, in plain words. Popular is built separately. */
export const MARKET_TABS: Array<{ id: MarketGroup; label: string; groups: MarketGroup[] }> = [
  { id: "OVER", label: "Next over", groups: ["OVER"] },
  { id: "INNINGS", label: "Team runs", groups: ["INNINGS", "SESSIONS"] },
  { id: "WICKETS", label: "Wickets", groups: ["WICKETS"] },
  { id: "PLAYERS", label: "Players", groups: ["PLAYERS"] },
  { id: "SPECIALS", label: "Fun picks", groups: ["SPECIALS"] },
];

const POPULAR_LIMIT = 5;

/** The short list a new player sees first: who wins, then one question of each easy kind. */
export function popularMarkets(active: Market[]): Market[] {
  const ordered = [...active].sort((a, b) => a.sortOrder - b.sortOrder);
  const firstOf = (type: string) => ordered.filter((m) => m.type === type).slice(0, 1);
  const picks = [...ordered.filter((m) => m.group === "MAIN"), ...firstOf("NEXT_OVER_RUNS"), ...firstOf("INNINGS_TOTAL"), ...firstOf("SESSION_RUNS")];
  return (picks.length > 0 ? picks : ordered).slice(0, POPULAR_LIMIT);
}

/** The engine labels the first innings "1st Innings", and later ones by the batting team's name. */
const isInningsLabel = (label: string): boolean => /innings/i.test(label);

/** Rewrites the engine's market name as a question anyone can answer. */
export function marketQuestion({ type, name }: MarketWording): string {
  switch (type) {
    case "MATCH_WINNER":
      return "Who will win the match?";
    case "TOSS_WINNER":
      return "Who will win the toss?";
    case "OPENING_PARTNERSHIP":
      return "Which team's first two batters will score more?";
    case "INNINGS_TOTAL": {
      const label = /^(.+) Total Runs$/.exec(name)?.[1];
      if (!label) return name;
      return isInningsLabel(label) ? `How many runs in the ${label.toLowerCase()}?` : `How many runs will ${label} score?`;
    }
    case "SESSION_RUNS": {
      const m = /^(.+) Overs 1.(\d+) Runs$/.exec(name);
      if (!m?.[1]) return name;
      return isInningsLabel(m[1]) ? `Runs in the ${m[1].toLowerCase()} after ${m[2]} overs?` : `${m[1]} runs after ${m[2]} overs?`;
    }
    case "NEXT_OVER_RUNS": {
      const m = /^(.+) Over (\d+) Runs$/.exec(name);
      return m ? `How many runs will ${m[1]} score in over ${m[2]}?` : name;
    }
    case "FALL_OF_NEXT_WICKET": {
      const m = /^(.+) Fall of (\S+) Wicket/.exec(name);
      return m ? `${m[1]} score when wicket no. ${m[2]?.replace(/\D/g, "")} falls?` : name;
    }
    case "DISMISSAL_METHOD": {
      const m = /^(.+) Method of (\S+) Dismissal$/.exec(name);
      return m ? `How will ${m[1]} lose wicket no. ${m[2]?.replace(/\D/g, "")}?` : name;
    }
    case "TOP_BATSMAN": {
      const team = /—\s*(.+)$/.exec(name)?.[1];
      return team ? `Who will score the most runs for ${team}?` : name;
    }
    case "TOP_BOWLER": {
      const team = /—\s*(.+)$/.exec(name)?.[1];
      return team ? `Who will take the most wickets for ${team}?` : name;
    }
    case "PLAYER_RUNS": {
      const player = /^(.+) Runs \(/.exec(name)?.[1];
      return player ? `How many runs will ${player} score?` : name;
    }
    default:
      return name;
  }
}

/** Over and under on 145.5 really mean 146 or more, and 145 or less. */
function atLeast(line: string): { more: string; less: string } {
  const value = Number(line);
  if (Number.isInteger(value)) return { more: `More than ${value}`, less: `Less than ${value}` };
  return { more: `${Math.ceil(value)} or more`, less: `${Math.floor(value)} or less` };
}

/** The answer button's text. Lines live inside the answer, so nobody has to decode "Over 145.5". */
export function optionLabel({ type, line }: MarketWording, selectionName: string): string {
  if (type === "DISMISSAL_METHOD" && selectionName.startsWith("Other")) return "Other way";
  if (!line) return selectionName;
  const { more, less } = atLeast(line);
  if (selectionName === "Over") return more;
  if (selectionName === "Under") return less;
  if (selectionName === "Yes") return more;
  if (selectionName === "No") return less;
  return `${selectionName} ${line}`;
}
