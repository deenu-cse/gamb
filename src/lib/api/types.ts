/**
 * Response shapes from gambknd (mirrors the backend's *.views.ts). Amounts are integer minor
 * units (1 token = 100); odds are decimal ×100 (185 = 1.85); probabilities are basis points.
 */

export type Role = "user" | "admin" | "superadmin";
export type OddsFormat = "decimal" | "fractional" | "american";
export type Theme = "dark" | "light" | "system";

export interface ResponsiblePlay {
  dailyStakeLimit: number | null;
  dailyLossLimit: number | null;
  sessionReminderMinutes: number | null;
  cooldownUntil: string | null;
  selfExcludedUntil: string | null;
  pendingIncrease: { dailyStakeLimit?: number | null; dailyLossLimit?: number | null; effectiveAt: string } | null;
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  role: Role;
  status: "active" | "suspended" | "self_excluded";
  emailVerified: boolean;
  hasPassword: boolean;
  googleLinked: boolean;
  totpEnabled: boolean;
  /** stakePresets: ten quick stakes in minor units, defaults until the user saves their own. */
  preferences: { oddsFormat: OddsFormat; acceptBetterOdds: boolean; theme: Theme; stakePresets: number[] };
  responsiblePlay: ResponsiblePlay;
  /** Missing only from a server that predates WhatsApp. */
  whatsapp?: UserWhatsapp;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface WhatsappPrefs {
  matchReminders: boolean;
  matchResults: boolean;
  securityAlerts: boolean;
  bonusReminders: boolean;
}

export interface UserWhatsapp {
  /** E.164, e.g. +919876543210; null when no number is linked. */
  phone: string | null;
  /** Alerts on. Login codes are sent either way. */
  optIn: boolean;
  /** They replied STOP on WhatsApp. */
  optedOut: boolean;
  prefs: WhatsappPrefs;
}

/** What the server says after sending a code. */
export interface OtpSent {
  /** Masked, e.g. "+91 98•••••210". */
  to: string;
  expiresInSec: number;
  resendInSec: number;
}

export type WhatsAppVerifyResult =
  | { needsSignup: true; signupToken: string; phone: string }
  | { needsSignup: false; user: User; accessExpiresInSec: number };

export interface WhatsAppStatus {
  enabled: boolean;
  loginEnabled: boolean;
  /** sandbox: Twilio's shared test number; players send the join code first. */
  mode: "sandbox" | "live" | null;
  /** The number messages come from, E.164. */
  number: string | null;
  /** e.g. "join silver-tiger" (sandbox only). */
  sandboxJoinCode: string | null;
}

export interface SessionInfo {
  id: string;
  realm: "user" | "admin";
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
  lastUsedAt: string;
  current: boolean;
}

export interface Wallet {
  unitsPerToken: number;
  balance: number;
  locked: number;
  available: number;
  lifetimeStaked: number;
  lifetimeWon: number;
  lifetimeBonuses: number;
  netPnl: number;
  dailyBonus: { amount: number; available: boolean; nextAvailableAt: string | null };
  updatedAt: string;
}

export type LedgerType =
  | "ADMIN_CREDIT" | "ADMIN_DEBIT" | "WELCOME_BONUS" | "DAILY_BONUS" | "BET_STAKE" | "BET_REFUND"
  | "BET_STAKE_CAPTURE" | "BET_PAYOUT" | "CASHOUT" | "BET_RESETTLE_REVERSAL" | "WITHDRAWAL_REQUEST" | "WITHDRAWAL_REFUND" | "WITHDRAWAL_PAID";

export interface Transaction {
  id: string;
  txnId: string;
  type: LedgerType;
  bucket: "available" | "locked";
  direction: "debit" | "credit";
  amount: number;
  signedAmount: number;
  balanceAfter: number | null;
  refType: string | null;
  refId: string | null;
  createdAt: string;
}

export type MatchStatus = "UPCOMING" | "TOSS" | "LIVE" | "INNINGS_BREAK" | "RAIN_DELAY" | "COMPLETED" | "ABANDONED" | "NO_RESULT";
export type MatchFormat = "T10" | "T20" | "ODI" | "TEST";

export interface TeamRef {
  key: string;
  name: string;
  shortName: string;
  logoUrl: string | null;
}

export interface InningsBrief {
  number: number;
  teamKey: string;
  runs: number;
  wickets: number;
  balls: number;
  overs: string;
  isComplete: boolean;
  target: number | null;
}

export interface MatchResult {
  type: "WIN" | "TIE" | "DRAW" | "NO_RESULT" | "ABANDONED";
  winnerKey: string | null;
  margin: { value: number; unit: "RUNS" | "WICKETS" } | null;
  method: "DLS" | null;
  superOver: boolean;
  confident: boolean;
}

export interface MatchSummary {
  id: string;
  source: "live" | "replay";
  title: string;
  matchLabel: string | null;
  series: { id: string | null; name: string | null };
  format: MatchFormat;
  teams: TeamRef[];
  venue: { name: string; city: string | null } | null;
  startTime: string;
  startTimeConfirmed: boolean;
  status: MatchStatus;
  statusText: string;
  score: InningsBrief[];
  result: MatchResult | null;
  bettingEnabled: boolean;
  featured: boolean;
  stale: boolean;
  lastSyncedAt: string;
}

export interface CreaseBatter { id: string; name: string; runs: number; balls: number; fours: number; sixes: number }
export interface CreaseBowler { id: string; name: string; balls: number; runs: number; wickets: number; maidens: number }

export interface CurrentState {
  inningsNumber: number;
  battingTeamKey: string;
  bowlingTeamKey: string;
  runs: number;
  wickets: number;
  balls: number;
  runRate100: number;
  target: number | null;
  runsNeeded: number | null;
  ballsRemaining: number | null;
  requiredRunRate100: number | null;
  striker: CreaseBatter | null;
  nonStriker: CreaseBatter | null;
  bowler: CreaseBowler | null;
  partnership: { runs: number; balls: number };
  lastSixBalls: string[];
  currentOverRuns: number;
  winProbabilityBps: number | null;
}

export interface MatchLive extends MatchSummary {
  scheduledOvers: number | null;
  toss: { winnerKey: string; decision: "BAT" | "BOWL" } | null;
  currentState: CurrentState | null;
  capabilities: { ballByBall: boolean; scorecard: boolean; toss: boolean; squads: boolean; playerStats: boolean };
}

export interface BatterLine { playerId: string; name: string; runs: number; balls: number; fours: number; sixes: number; dismissal: string | null; isOut: boolean }
export interface BowlerLine { playerId: string; name: string; balls: number; maidens: number; runs: number; wickets: number; wides: number; noBalls: number }

export interface Innings {
  number: number;
  battingTeamKey: string;
  bowlingTeamKey: string;
  runs: number;
  wickets: number;
  balls: number;
  isComplete: boolean;
  target: number | null;
  allottedBalls: number | null;
  extras: { wides: number; noBalls: number; byes: number; legByes: number; penalty: number; total: number } | null;
  batting: BatterLine[];
  bowling: BowlerLine[];
  fallOfWickets: Array<{ wicket: number; runs: number; balls: number; playerId: string | null; playerName: string | null }>;
}

export interface Scorecard {
  teams: TeamRef[];
  toss: MatchLive["toss"];
  result: MatchResult | null;
  innings: Innings[];
}

export interface Ball {
  id: string;
  innings: number;
  over: number;
  ballInOver: number;
  seq: number;
  label: string;
  batter: { id: string; name: string };
  bowler: { id: string; name: string };
  runsBat: number;
  totalRuns: number;
  extras: { wides: number; noBalls: number; byes: number; legByes: number; penalty: number };
  isLegal: boolean;
  isBoundary: boolean;
  wicket: { kind: string; playerOutId: string; playerOutName: string; fielderName: string | null } | null;
  commentary: string;
  scoreAfter: { runs: number; wickets: number; balls: number };
  occurredAt: string;
}

export interface OversSeries {
  innings: number;
  teamKey: string;
  overs: Array<{ over: number; runs: number; wickets: number; cumulative: number }>;
}

export interface SquadPlayer {
  playerId: string;
  name: string;
  role: string;
  battingStyle: "RHB" | "LHB" | null;
  bowlingStyle: string | null;
  bowlingType: "PACE" | "SPIN" | null;
  country: string | null;
  imageUrl: string | null;
}

export type MarketStatus = "PENDING" | "OPEN" | "SUSPENDED" | "CLOSED" | "SETTLED" | "VOID";
export type MarketGroup = "MAIN" | "INNINGS" | "SESSIONS" | "OVER" | "WICKETS" | "PLAYERS" | "SPECIALS";

export interface Selection {
  id: string;
  name: string;
  odds: number;
  /** Price to lay at; null when the selection can only be backed. */
  layOdds: number | null;
  status: "ACTIVE" | "REMOVED" | "WINNER" | "LOSER" | "VOID" | "DEAD_HEAT";
  teamKey: string | null;
  playerId: string | null;
  /** Sessions: the x.5 line this side is offered at (No and Yes sit one run apart). Absent on older servers. */
  lineX10?: number | null;
}

export interface Market {
  id: string;
  matchId: string;
  type: string;
  key: string;
  group: MarketGroup;
  name: string;
  status: MarketStatus;
  suspendReason: string | null;
  inPlay: boolean;
  line: string | null;
  lineX10: number | null;
  selections: Selection[];
  betDelayMs: number;
  minStake: number;
  maxStake: number;
  sortOrder: number;
  result: { winningSelectionIds: string[]; isVoid: boolean; settledValue: number | null } | null;
  version: number;
  updatedAt: string;
}

export type BetStatus = "PENDING_DELAY" | "ACCEPTED" | "REJECTED" | "WON" | "LOST" | "VOID" | "CASHED_OUT";

export interface Bet {
  id: string;
  kind: "SINGLE" | "ACCA";
  side: "BACK" | "LAY";
  status: BetStatus;
  /** For a lay, the backer's stake: what the user wins if the selection loses. */
  stake: number;
  /** Tokens locked while open: the stake for a back, the backer's winnings for a lay. */
  liability: number;
  odds: number;
  potentialReturn: number;
  payout: number;
  legs: Array<{
    matchId: string;
    marketId: string;
    selectionId: string;
    matchTitle: string;
    marketType: string;
    marketName: string;
    selectionName: string;
    line: string | null;
    /** The x.5 line the leg was struck at (a session's run), or null. */
    lineX10?: number | null;
    odds: number;
    requestedOdds: number;
    inPlay: boolean;
    result: "PENDING" | "WON" | "LOST" | "VOID" | "DEAD_HEAT";
  }>;
  placedAt: string;
  acceptAt: string | null;
  acceptedAt: string | null;
  settledAt: string | null;
  rejectReason: string | null;
  voidReason: string | null;
  cashout: { amount: number; at: string } | null;
}

/** One range of final numbers on a session and what the user's open bets make or lose there. */
export interface RunPositionRow {
  from: number;
  /** null: "and above". */
  to: number | null;
  /** Minor units. */
  pnl: number;
}

export interface RunPosition {
  marketId: string;
  bets: number;
  rows: RunPositionRow[];
}

export interface CashoutQuote {
  betId: string;
  amount: number;
  stake: number;
  placedOdds: number;
  currentOdds: number;
  expiresAt: string;
  quoteToken: string;
}

export interface Notification {
  id: string;
  type: "BET_SETTLED" | "BET_REJECTED" | "BET_RESETTLED" | "BET_VOIDED" | "CASHOUT" | "BONUS_AVAILABLE" | "ADMIN_CREDIT" | "ADMIN_DEBIT" | "TOKEN_REQUEST" | "WITHDRAWAL" | "SYSTEM";
  title: string;
  body: string;
  data: Record<string, unknown> | null;
  read: boolean;
  createdAt: string;
}

export interface LeaderboardRow {
  rank: number;
  userId: string;
  name: string;
  avatar: string | null;
  netProfit: number;
  staked: number;
  bets: number;
  roiBps: number;
}

export interface PlayerProfile {
  id: string;
  source: "live" | "replay";
  name: string;
  role: string;
  battingStyle: "RHB" | "LHB" | null;
  bowlingStyle: string | null;
  bowlingType: "PACE" | "SPIN" | null;
  country: string | null;
  imageUrl: string | null;
  teamKeys: string[];
  stats: {
    batting: Partial<Record<"TEST" | "ODI" | "T20", { matches: number; innings: number; runs: number; ballsFaced: number; highScore: number; highScoreNotOut: boolean; average100: number; strikeRate100: number; fours: number; sixes: number; fifties: number; hundreds: number }>>;
    bowling: Partial<Record<"TEST" | "ODI" | "T20", { matches: number; innings: number; balls: number; runs: number; wickets: number; average100: number; economy100: number; strikeRate100: number; bestInnings: { wickets: number; runs: number } | null }>>;
  } | null;
}

export interface TeamSearchHit {
  key: string;
  name: string;
  shortName: string;
  logoUrl: string | null;
  flagUrl: string | null;
}

export interface TeamCompare {
  a: CompareSide;
  b: CompareSide;
  headToHead: { played: number; aWins: number; bWins: number; other: number; matches: CompareMatch[] };
  venue: string | null;
}
export interface CompareMatch { matchId: string; title: string; date: string; opponent: string; outcome: "W" | "L" | "T" | "NR"; venue: string | null }
export interface CompareSide {
  key: string;
  name: string;
  logoUrl: string | null;
  recentForm: Array<"W" | "L" | "T" | "NR">;
  recentMatches: CompareMatch[];
  batting: { inningsPlayed: number; averageScore: number | null; highest: number | null };
  venueRecord: { played: number; won: number } | null;
}

export interface PlayerCompare {
  format: "T20" | "ODI" | "TEST";
  a: PlayerCompareSide;
  b: PlayerCompareSide;
}
export interface PlayerCompareSide {
  player: PlayerProfile;
  radar: Record<"battingAverage" | "strikeRate" | "boundaryRate" | "economy" | "wicketsPerMatch" | "bowlingStrikeRate", number>;
}

export interface PnlMatch {
  /** null for combo bets, which span matches. */
  matchId: string | null;
  matchTitle: string;
  pnl: number;
  bets: number;
  lastSettledAt: string;
  markets: Array<{ marketName: string; marketType: string; pnl: number; bets: number }>;
}

export interface PlatformStatus {
  maintenance: { enabled: boolean; message: string };
  /** WhatsApp help number, digits with country code; "" when the team hasn't set one. */
  supportWhatsapp: string;
  providerMode: "live" | "replay";
  unitsPerToken: number;
  serverTime: string;
  /** Missing only from a server that predates WhatsApp. */
  whatsapp?: WhatsAppStatus;
}

export interface ApiMeta {
  requestId?: string;
  nextCursor?: string | null;
  [key: string]: unknown;
}

/** Asking the team for more free play tokens. */
export interface TokenRequest {
  id: string;
  /** Minor units. */
  amount: number;
  note: string;
  paymentMethod: "QR" | "UPI" | "BANK";
  utr: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";
  /** Why it was declined, or the team's note on an approval. */
  reason: string | null;
  createdAt: string;
  decidedAt: string | null;
  hasPaymentProof?: boolean;
}

export interface Withdrawal {
  id: string;
  amount: number;
  payoutMethod: "UPI" | "BANK";
  payoutDetails: string;
  note: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";
  reason: string | null;
  payoutReference: string | null;
  txnId: string;
  payoutTxnId: string | null;
  createdAt: string;
  decidedAt: string | null;
}
