import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PageTitle } from "@/components/common/states";

export const metadata: Metadata = { title: "Rules" };

function Rule({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-xl bg-card p-3 ring-1 ring-foreground/10">
      <h2 className="mb-1.5 text-base font-extrabold text-primary">{title}</h2>
      <div className="space-y-1.5 text-sm leading-relaxed text-muted-foreground [&_strong]:text-foreground">{children}</div>
    </section>
  );
}

/** How every market on Gamb works and settles, in plain words. Matches gambknd docs/MARKET_RULES.md. */
export default function RulesPage() {
  return (
    <div className="max-w-3xl space-y-3">
      <PageTitle hint="Gamb uses play tokens only. Tokens have no cash value and can't be bought, sold or withdrawn.">Rules</PageTitle>

      <Rule title="Back and lay">
        <p>
          <strong>Back</strong> means you think a team will win. If it does, you win your stake × (price − 1) and get your stake back. If it doesn&apos;t, you lose your stake.
        </p>
        <p>
          <strong>Lay</strong> means you think a team won&apos;t win. If it doesn&apos;t, you win the stake you laid. If it does, you pay stake × (price − 1). That amount is your <strong>liability</strong>, and it is held from your balance while the bet is open.
        </p>
        <p>Lay prices are always a little higher than back prices. Only Match Odds and Bookmaker can be laid.</p>
      </Rule>

      <Rule title="Exposure and book">
        <p>
          <strong>Exposure</strong> is the total held for your open bets. It comes back when a bet settles.
        </p>
        <p>
          Under each team you see your <strong>book</strong>: what you would be up or down if that team won, counting all your open single bets on the market. While a stake is typed in the slip, the arrow shows what the new bet would change.
        </p>
      </Rule>

      <Rule title="Bookmaker and Match Odds">
        <p>Both settle on the official result of the match. A tie decided by a Super Over goes to the Super Over winner. Abandoned and no-result matches, or a tie with no Super Over, are cancelled and every stake and liability is returned.</p>
        <p>Bookmaker shows its prices as rates: 85 means a price of 1.85.</p>
      </Rule>

      <Rule title="Fancy (sessions)">
        <p>
          Each session has a run and two rates. <strong>Yes</strong> wins if the runs reach the number shown or more. <strong>No</strong> wins if they stay below it. The rate is what 100 tokens win: rate 90 on a 100 bet wins 90, and a loss costs the 100 you bet.
        </p>
        <p>Over runs count every run in the innings up to the end of that over, extras included. If the innings ends earlier, its final total counts. If rain or a reduced innings means the overs are never bowled, the session is cancelled and stakes are returned.</p>
        <p>Player runs settle on that batter&apos;s score in the innings. Fall of wicket sessions settle on the team score when that wicket falls, or the final total if it never does.</p>
      </Rule>

      <Rule title="Betting while a match is live">
        <p>Prices pause on every ball and reopen a few seconds later. An in-play bet waits out a short delay before it is accepted. If the price moves against it or the market pauses in that time, the bet is not accepted and your tokens are returned.</p>
        <p>The bet slip closes itself after 10 seconds, so a price can&apos;t be placed long after you clicked it. Click the price again to place it at today&apos;s odds.</p>
      </Rule>

      <Rule title="Corrections">
        <p>If an official result is corrected after a market has settled, the market is settled again. Your balance is adjusted, and the full history stays in your account statement.</p>
      </Rule>
    </div>
  );
}
