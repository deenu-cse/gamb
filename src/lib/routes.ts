/** Pages that need a signed-in player. Shared by the route guard and the session-lost redirect. */
const PROTECTED = ["/bets", "/wallet", "/profile", "/notifications", "/pnl", "/stake-settings"];

export function isProtected(pathname: string): boolean {
  return PROTECTED.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}
