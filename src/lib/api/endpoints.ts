import { api } from "./client";
import type {
  Ball, Bet, CashoutQuote, LeaderboardRow, Market, MatchLive, MatchSummary, Notification, OversSeries,
  PlatformStatus, PlayerCompare, PlayerProfile, Scorecard, SessionInfo, SquadPlayer, TeamCompare, TeamSearchHit,
  Transaction, User, Wallet, ResponsiblePlay, OddsFormat, Theme, PnlMatch, TokenRequest, Withdrawal,
  OtpSent, WhatsAppVerifyResult, WhatsappPrefs, RunPosition,
} from "./types";

const data = async <T>(p: Promise<{ data: T }>): Promise<T> => (await p).data;

export const authApi = {
  me: () => data(api.get<User>("/api/auth/me")),
  login: (body: { email: string; password: string }) => data(api.post<{ user: User }>("/api/auth/login", body)),
  register: (body: { name: string; email: string; password: string; acceptTerms: true }) => data(api.post<{ user: User }>("/api/auth/register", body)),
  google: (idToken: string) => data(api.post<{ user: User }>("/api/auth/google", { idToken })),
  logout: () => data(api.post<{ loggedOut: boolean }>("/api/auth/logout")),
  logoutAll: () => data(api.post<{ revoked: number }>("/api/auth/logout-all")),
  forgot: (email: string) => data(api.post<{ message: string }>("/api/auth/forgot-password", { email })),
  reset: (token: string, password: string) => data(api.post<{ message: string }>("/api/auth/reset-password", { token, password })),
  verifyEmail: (token: string) => data(api.post<{ verified: boolean }>("/api/auth/verify-email", { token })),
  resendVerification: () => data(api.post<{ sent: boolean }>("/api/auth/resend-verification")),
  whatsappStart: (phone: string) => data(api.post<OtpSent>("/api/auth/whatsapp/start", { phone })),
  whatsappVerify: (phone: string, code: string) => data(api.post<WhatsAppVerifyResult>("/api/auth/whatsapp/verify", { phone, code })),
  whatsappSignup: (body: { signupToken: string; name: string; email: string; acceptTerms: true }) => data(api.post<{ user: User }>("/api/auth/whatsapp/signup", body)),
};

export const usersApi = {
  update: (body: { name?: string; avatar?: string | null }) => data(api.patch<User>("/api/users/me", body)),
  preferences: (body: Partial<{ oddsFormat: OddsFormat; acceptBetterOdds: boolean; theme: Theme; stakePresets: number[] }>) => data(api.patch<User>("/api/users/me/preferences", body)),
  responsiblePlay: (body: Pick<ResponsiblePlay, "dailyStakeLimit" | "dailyLossLimit" | "sessionReminderMinutes">) => data(api.put<User>("/api/users/me/responsible-play", body)),
  takeBreak: (duration: "24h" | "7d" | "30d") => data(api.post<User>("/api/users/me/break", { duration })),
  selfExclude: (duration: "6m" | "1y" | "permanent") => data(api.post<User>("/api/users/me/self-exclude", { duration, confirm: true })),
  changePassword: (body: { currentPassword?: string; newPassword: string }) => data(api.post<{ changed: boolean }>("/api/users/me/password", body)),
  sessions: () => data(api.get<SessionInfo[]>("/api/users/me/sessions")),
  revokeSession: (id: string) => data(api.del<{ revoked: boolean }>(`/api/users/me/sessions/${id}`)),
  whatsappStart: (phone: string) => data(api.post<OtpSent>("/api/users/me/whatsapp/start", { phone })),
  whatsappVerify: (phone: string, code: string) => data(api.post<User>("/api/users/me/whatsapp/verify", { phone, code })),
  whatsappUpdate: (body: { optIn?: boolean; prefs?: Partial<WhatsappPrefs> }) => data(api.patch<User>("/api/users/me/whatsapp", body)),
  whatsappUnlink: () => data(api.del<User>("/api/users/me/whatsapp")),
};

export const walletApi = {
  get: () => data(api.get<Wallet>("/api/wallet")),
  claimDaily: () => data(api.post<Wallet>("/api/wallet/daily-bonus")),
  transactions: (q: { type?: string; cursor?: string; limit?: number; from?: string; to?: string }) => api.get<Transaction[]>("/api/wallet/transactions", q),
};

export const matchesApi = {
  list: (bucket: "live" | "upcoming" | "recent", limit = 20) => data(api.get<MatchSummary[]>("/api/matches", { bucket, limit })),
  get: (id: string) => data(api.get<MatchLive>(`/api/matches/${id}`)),
  markets: (id: string) => data(api.get<Market[]>(`/api/matches/${id}/markets`)),
  scorecard: (id: string) => data(api.get<Scorecard>(`/api/matches/${id}/scorecard`)),
  commentary: (id: string, cursor?: string) => api.get<Ball[]>(`/api/matches/${id}/commentary`, { cursor, limit: 30 }),
  overs: (id: string) => data(api.get<OversSeries[]>(`/api/matches/${id}/overs`)),
  squads: (id: string) => data(api.get<Array<{ teamKey: string; players: SquadPlayer[]; lineup?: boolean }>>(`/api/matches/${id}/squads`)),
  featured: (limit = 8) => data(api.get<Array<{ match: MatchSummary; market: Market }>>("/api/markets/featured", { limit })),
  teams: (q: string) => data(api.get<TeamSearchHit[]>("/api/teams", { q, limit: 10 })),
  players: (q: string) => data(api.get<PlayerProfile[]>("/api/players", { q, limit: 10 })),
};

export interface PlaceBetBody {
  /** `lineX10` is required on sessions: the run the user clicked (lines move every ball). */
  legs: Array<{ marketId: string; selectionId: string; odds: number; lineX10?: number }>;
  stake: number;
  side?: "BACK" | "LAY";
  idempotencyKey: string;
  acceptBetterOdds?: boolean;
}

/** marketId → selectionId → minor units the user is up (+) or down (−) if that selection wins. */
export type Positions = Record<string, Record<string, number>>;

export const betsApi = {
  place: (body: PlaceBetBody) => data(api.post<Bet>("/api/bets", body as unknown as Record<string, unknown>)),
  list: (status: "open" | "settled" | "all", cursor?: string) => api.get<Bet[]>("/api/bets", { status, cursor, limit: 20 }),
  get: (id: string) => data(api.get<Bet>(`/api/bets/${id}`)),
  positions: (matchId: string) => data(api.get<Positions>("/api/bets/positions", { matchId })),
  runPosition: (marketId: string) => data(api.get<RunPosition>("/api/bets/run-position", { marketId })),
  pnl: (from: string, to: string) => data(api.get<PnlMatch[]>("/api/bets/pnl", { from, to })),
  quote: (id: string) => data(api.get<CashoutQuote>(`/api/bets/${id}/cashout-quote`)),
  cashout: (id: string, quoteToken: string) => data(api.post<Bet>(`/api/bets/${id}/cashout`, { quoteToken })),
};

export const notificationsApi = {
  list: (unread = false) => api.get<Notification[]>("/api/notifications", { unread: String(unread), limit: 20 }),
  read: (id: string) => data(api.post<{ read: boolean }>(`/api/notifications/${id}/read`)),
  readAll: () => data(api.post<{ updated: number }>("/api/notifications/read-all")),
};

export const leaderboardApi = {
  get: (period: "daily" | "weekly" | "all", metric: "profit" | "roi") =>
    api.get<{ rows: LeaderboardRow[]; me: LeaderboardRow | null }>("/api/leaderboard", { period, metric, limit: 50 }),
};

export const compareApi = {
  teams: (a: string, b: string) => data(api.get<TeamCompare>("/api/compare/teams", { a, b })),
  players: (a: string, b: string, format: "T20" | "ODI" | "TEST") => data(api.get<PlayerCompare>("/api/compare/players", { a, b, format })),
};

export const statusApi = {
  get: () => data(api.get<PlatformStatus>("/api/status")),
};

export const tokenRequestsApi = {
  list: () => data(api.get<TokenRequest[]>("/api/token-requests")),
  paymentQr: () => data(api.get<{ imageDataUrl: string | null; upiId: string; bankDetails: string }>("/api/token-requests/payment-qr")),
  create: (body: { amount: number; note: string; paymentProof: string; paymentMethod: "QR" | "UPI" | "BANK"; utr: string }) => data(api.post<TokenRequest>("/api/token-requests", body)),
  cancel: (id: string) => data(api.post<TokenRequest>(`/api/token-requests/${id}/cancel`)),
};

export const withdrawalsApi = {
  list: () => data(api.get<Withdrawal[]>("/api/withdrawals")),
  create: (body: { amount: number; payoutMethod: Withdrawal["payoutMethod"]; payoutDetails: string; note: string }) =>
    data(api.post<Withdrawal>("/api/withdrawals", body)),
  cancel: (id: string) => data(api.post<Withdrawal>(`/api/withdrawals/${id}/cancel`)),
};
