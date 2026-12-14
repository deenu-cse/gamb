import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import { betsApi } from "@/lib/api/endpoints";
import type { Bet } from "@/lib/api/types";
import { market, renderApp, resetSlip, selection, testUser, testWallet } from "@/test/utils";
import { SLIP_SECONDS, useSlip } from "@/stores/slip";
import { FancyTable } from "./fancy-table";
import { RunnerTable } from "./runner-table";
import { SlipBox } from "./slip-box";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() }) }));

const place = vi.spyOn(betsApi, "place");
const runPosition = vi.spyOn(betsApi, "runPosition");
const quote = vi.spyOn(betsApi, "quote");
const signedIn = { user: testUser(), wallet: testWallet };
const match = { title: "India v NZ", teams: [] };
const odds = () => market({ selections: [selection(), selection({ id: "b", name: "NZ", odds: 210, layOdds: 214, teamKey: "nz" })] });

/** An accepted back on India in Match Odds: the kind of bet that can be cashed out. */
const openBet = (over: Partial<Bet> = {}): Bet => ({
  id: "b1", kind: "SINGLE", side: "BACK", status: "ACCEPTED", stake: 100_00, liability: 100_00, odds: 200, potentialReturn: 200_00, payout: 0,
  legs: [
    {
      matchId: "x1", marketId: "m1", selectionId: "a", matchTitle: "India v NZ", marketType: "MATCH_WINNER", marketName: "Match Winner", selectionName: "India",
      line: null, odds: 200, requestedOdds: 200, inPlay: true, result: "PENDING",
    },
  ],
  placedAt: "2026-01-01T00:00:00Z", acceptAt: null, acceptedAt: "2026-01-01T00:00:00Z", settledAt: null, rejectReason: null, voidReason: null, cashout: null,
  ...over,
});

beforeEach(() => {
  place.mockReset();
  runPosition.mockReset();
  quote.mockReset();
  vi.mocked(toast.success).mockClear();
  vi.mocked(toast.error).mockClear();
  resetSlip();
});

describe("runner table", () => {
  it("opens a back or a lay pick at the clicked price", async () => {
    const user = userEvent.setup();
    renderApp(<RunnerTable variant="odds" market={odds()} match={match} positions={undefined} />, signedIn);
    await user.click(screen.getByRole("button", { name: "Lay India at 1.9" }));
    expect(useSlip.getState().pick).toMatchObject({ marketId: "m1", selectionId: "a", side: "LAY", odds: 190, marketLabel: "Match Odds", fancy: null });
    await user.click(screen.getByRole("button", { name: "Back NZ at 2.1" }));
    expect(useSlip.getState().pick).toMatchObject({ selectionId: "b", side: "BACK", odds: 210 });
  });

  it("covers a suspended market and refuses clicks", async () => {
    const user = userEvent.setup();
    renderApp(<RunnerTable variant="odds" market={market({ status: "SUSPENDED", suspendReason: "BALL" })} match={match} positions={undefined} />, signedIn);
    expect(screen.getByText("BALL COMING")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Back India/ }));
    expect(useSlip.getState().pick).toBeNull();
  });

  it("shows the book under each runner, and what the slip would change", () => {
    useSlip.getState().open({
      marketId: "m1", selectionId: "a", matchId: "x1", matchTitle: "x", marketLabel: "Match Odds", selectionName: "India", side: "BACK", fancy: null, odds: 200,
      minStake: 100, maxStake: 5_000_000, marketStatus: "OPEN", suspendReason: null,
    });
    useSlip.getState().setStake("100");
    renderApp(<RunnerTable variant="odds" market={odds()} match={match} positions={{ a: 50_00, b: -20_00 }} />, signedIn);
    expect(screen.getByText("+50")).toBeInTheDocument();
    expect(screen.getByText("+150")).toBeInTheDocument(); // +50 now, +100 more if India wins
    expect(screen.getByText("−120")).toBeInTheDocument(); // −20 now, −100 more if NZ wins
  });

  it("quotes the bookmaker as rates", () => {
    renderApp(<RunnerTable variant="bookmaker" market={odds()} match={match} positions={undefined} />, signedIn);
    expect(screen.getByRole("button", { name: "Back India at 1.85" })).toHaveTextContent("85");
  });

  it("offers Cashout in the Match Odds header once the user backs this market", async () => {
    const user = userEvent.setup();
    quote.mockResolvedValue({ betId: "b1", amount: 150_00, stake: 100_00, placedOdds: 200, currentOdds: 140, expiresAt: new Date(Date.now() + 10_000).toISOString(), quoteToken: "q1" });
    renderApp(<RunnerTable variant="odds" market={odds()} match={match} positions={undefined} />, { ...signedIn, openBets: [openBet()] });
    await user.click(screen.getByRole("button", { name: "Cashout" }));
    expect(await screen.findByText("Back India · 100 at 2")).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: /Take this offer/ })).toBeInTheDocument();
    expect(quote).toHaveBeenCalledWith("b1");
  });

  it("has no Cashout without a back bet on this market, nor on the bookmaker", () => {
    const elsewhere = openBet({ id: "b2", legs: openBet().legs.map((l) => ({ ...l, marketId: "m9" })) });
    renderApp(<RunnerTable variant="odds" market={odds()} match={match} positions={undefined} />, { ...signedIn, openBets: [openBet({ side: "LAY" }), elsewhere] });
    expect(screen.queryByRole("button", { name: "Cashout" })).not.toBeInTheDocument();
    renderApp(<RunnerTable variant="bookmaker" market={odds()} match={match} positions={undefined} />, { ...signedIn, openBets: [openBet()] });
    expect(screen.queryByRole("button", { name: "Cashout" })).not.toBeInTheDocument();
  });

  it("keeps the bookmaker rate in the slip, not decimal odds", async () => {
    const user = userEvent.setup();
    renderApp(<RunnerTable variant="bookmaker" market={odds()} match={match} positions={undefined} />, signedIn);
    await user.click(screen.getByRole("button", { name: "Back NZ at 2.1" }));
    expect(useSlip.getState().pick).toMatchObject({ asRate: true, odds: 210 });
    renderApp(<SlipBox />, signedIn);
    expect(screen.getByLabelText("Rate")).toHaveTextContent("110");
  });
});

describe("fancy table", () => {
  const teams = { title: "India v NZ", teams: [{ key: "india", name: "India", shortName: "IND", logoUrl: null }] };
  const session = () =>
    market({
      id: "s1", type: "SESSION_RUNS", name: "India Overs 1–6 Runs", lineX10: 455, line: "45.5", betDelayMs: 3000,
      selections: [selection({ id: "yes", name: "Yes", odds: 190, layOdds: null }), selection({ id: "no", name: "No", odds: 210, layOdds: null })],
    });
  /** The moving-line format: No 165 / Yes 166, both at rate 100. */
  const moving = () =>
    market({
      id: "s2", type: "SESSION_RUNS", name: "India Overs 1–20 Runs", lineX10: 1655, line: "165.5",
      selections: [selection({ id: "no", name: "No", odds: 200, layOdds: null, lineX10: 1645 }), selection({ id: "yes", name: "Yes", odds: 200, layOdds: null, lineX10: 1655 })],
    });

  it("lists sessions as No / Yes with the run and rates, and picks a back on that side", async () => {
    const user = userEvent.setup();
    renderApp(<FancyTable markets={[session()]} match={teams} />, signedIn);
    expect(screen.getByText("6 Over Runs IND")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "No: under 46, rate 91" }));
    expect(useSlip.getState().pick).toMatchObject({ marketId: "s1", selectionId: "no", side: "BACK", odds: 210, fancy: { run: 46, yes: false, lineX10: 455 }, selectionName: "No 46" });
  });

  it("shows each side's own run at rate 100 and picks the line on screen", async () => {
    const user = userEvent.setup();
    renderApp(<FancyTable markets={[moving()]} match={teams} />, signedIn);
    expect(screen.getByRole("button", { name: "No: under 165, rate 100" })).toHaveTextContent("165");
    const yes = screen.getByRole("button", { name: "Yes: 166 or more, rate 100" });
    expect(yes).toHaveTextContent("166");
    await user.click(yes);
    expect(useSlip.getState().pick).toMatchObject({ marketId: "s2", selectionId: "yes", odds: 200, fancy: { run: 166, yes: true, lineX10: 1655 }, selectionName: "Yes 166" });
  });

  it("opens the run position from the book icon", async () => {
    const user = userEvent.setup();
    runPosition.mockResolvedValue({
      marketId: "s2", bets: 2,
      rows: [{ from: 0, to: 164, pnl: -100_00 }, { from: 165, to: 165, pnl: 200_00 }, { from: 166, to: null, pnl: -100_00 }],
    });
    renderApp(<FancyTable markets={[moving()]} match={teams} />, signedIn);
    await user.click(screen.getByRole("button", { name: "Run position: 20 Over Runs IND" }));
    const book = await screen.findByRole("dialog");
    expect(await within(book).findByRole("rowheader", { name: "Up to 164" })).toBeInTheDocument();
    expect(within(book).getByRole("rowheader", { name: "165" })).toBeInTheDocument();
    expect(within(book).getByRole("rowheader", { name: "166+" })).toBeInTheDocument();
    expect(within(book).getByText("+200")).toBeInTheDocument();
    expect(within(book).getAllByText("−100")).toHaveLength(2);
    expect(runPosition).toHaveBeenCalledWith("s2");
  });

  it("says so when there are no bets on the session", async () => {
    const user = userEvent.setup();
    runPosition.mockResolvedValue({ marketId: "s2", bets: 0, rows: [] });
    renderApp(<FancyTable markets={[moving()]} match={teams} />, signedIn);
    await user.click(screen.getByRole("button", { name: /Run position/ }));
    expect(await screen.findByText("You have no bets on this session yet.")).toBeInTheDocument();
  });

  it("hides the book from visitors", () => {
    renderApp(<FancyTable markets={[moving()]} match={teams} />);
    expect(screen.getByRole("button", { name: "Yes: 166 or more, rate 100" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Run position/ })).not.toBeInTheDocument();
  });
});

describe("bet slip", () => {
  const open = (over: Partial<Parameters<ReturnType<typeof useSlip.getState>["open"]>[0]> = {}) =>
    useSlip.getState().open({
      marketId: "m1", selectionId: "a", matchId: "x1", matchTitle: "India v NZ", marketLabel: "Match Odds", selectionName: "India", side: "LAY", fancy: null, odds: 250,
      minStake: 10_00, maxStake: 5_000_00, marketStatus: "OPEN", suspendReason: null, ...over,
    });

  it("shows what a lay wins and risks, and places it as a lay", async () => {
    const user = userEvent.setup();
    place.mockResolvedValue({ id: "b1", status: "ACCEPTED", side: "LAY", odds: 250, legs: [{ selectionName: "India" }] } as Bet);
    open();
    renderApp(<SlipBox />, signedIn);
    await user.type(screen.getByLabelText("Stake"), "100");
    expect(screen.getByRole("button", { name: /Place Bet/ })).toHaveTextContent("Profit 100 · Risk 150");
    await user.click(screen.getByRole("button", { name: /Place Bet/ }));
    await waitFor(() => expect(place).toHaveBeenCalledTimes(1));
    expect(place.mock.calls[0]?.[0]).toMatchObject({ legs: [{ marketId: "m1", selectionId: "a", odds: 250 }], stake: 100_00, side: "LAY", acceptBetterOdds: true });
    await waitFor(() => expect(useSlip.getState().pick).toBeNull());
  });

  it("steps the odds along the ladder", async () => {
    const user = userEvent.setup();
    open({ odds: 200, side: "BACK" });
    renderApp(<SlipBox />, signedIn);
    await user.click(screen.getByRole("button", { name: "Raise odds" }));
    expect(useSlip.getState().pick?.odds).toBe(202);
    await user.click(screen.getByRole("button", { name: "Lower odds" }));
    await user.click(screen.getByRole("button", { name: "Lower odds" }));
    expect(useSlip.getState().pick?.odds).toBe(199);
  });

  it("shows a session's run and rate instead of an odds stepper", () => {
    open({ side: "BACK", odds: 190, fancy: { run: 46, yes: true, lineX10: 455 }, selectionName: "Yes 46" });
    renderApp(<SlipBox />, signedIn);
    expect(screen.getByText("46 / 90")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Raise odds" })).not.toBeInTheDocument();
  });

  it("places a session bet at the run on screen and shows a No rate the exchange way", async () => {
    const user = userEvent.setup();
    place.mockResolvedValue({ id: "b1", status: "ACCEPTED", side: "BACK", odds: 200, legs: [] } as unknown as Bet);
    open({ marketId: "s2", selectionId: "no", side: "BACK", odds: 200, fancy: { run: 165, yes: false, lineX10: 1645 }, selectionName: "No 165" });
    renderApp(<SlipBox />, signedIn);
    expect(screen.getByText("165 / 100")).toBeInTheDocument();
    await user.type(screen.getByLabelText("Stake"), "100");
    await user.click(screen.getByRole("button", { name: /Place Bet/ }));
    await waitFor(() => expect(place).toHaveBeenCalledTimes(1));
    expect(place.mock.calls[0]?.[0]).toMatchObject({ legs: [{ marketId: "s2", selectionId: "no", odds: 200, lineX10: 1645 }], stake: 100_00, side: "BACK" });
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Bet placed", { description: "No 165 at rate 100" }));
  });

  it("says the run changed when the session moved before the bet landed", async () => {
    const user = userEvent.setup();
    place.mockRejectedValue(new ApiError(409, "ODDS_CHANGED", "Odds changed"));
    open({ marketId: "s2", selectionId: "yes", side: "BACK", odds: 200, fancy: { run: 166, yes: true, lineX10: 1655 }, selectionName: "Yes 166" });
    renderApp(<SlipBox />, signedIn);
    await user.type(screen.getByLabelText("Stake"), "100");
    await user.click(screen.getByRole("button", { name: /Place Bet/ }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Run changed", { description: "The session moved on. Click the new run to bet again." }));
  });

  it("blocks a stake above the balance or the limits, and a paused market", async () => {
    const user = userEvent.setup();
    open({ side: "LAY", odds: 1000 });
    renderApp(<SlipBox />, signedIn);
    await user.type(screen.getByLabelText("Stake"), "200"); // risk 1,800 > 1,000 available
    expect(screen.getByRole("alert")).toHaveTextContent("You only have 1,000 available");
    expect(screen.getByRole("button", { name: /Place Bet/ })).toBeDisabled();
    act(() => useSlip.getState().syncMarket({ id: "m1", status: "SUSPENDED", suspendReason: "WICKET" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Paused: Wicket!");
  });

  it("keeps the pick and its idempotency key when the network drops, so a retry can't place twice", async () => {
    const user = userEvent.setup();
    place.mockRejectedValueOnce(new ApiError(0, "NETWORK_ERROR", "offline")).mockResolvedValueOnce({ id: "b1", status: "ACCEPTED", side: "BACK", odds: 250, legs: [] } as unknown as Bet);
    open({ side: "BACK" });
    renderApp(<SlipBox />, signedIn);
    await user.type(screen.getByLabelText("Stake"), "10");
    await user.click(screen.getByRole("button", { name: /Place Bet/ }));
    await waitFor(() => expect(place).toHaveBeenCalledTimes(1));
    await user.click(screen.getByRole("button", { name: /Place Bet/ }));
    await waitFor(() => expect(place).toHaveBeenCalledTimes(2));
    expect(place.mock.calls[1]?.[0].idempotencyKey).toBe(place.mock.calls[0]?.[0].idempotencyKey);
  });

  it("closes itself when the countdown runs out", () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    open();
    renderApp(<SlipBox />, signedIn);
    act(() => vi.advanceTimersByTime((SLIP_SECONDS + 1) * 1000));
    expect(useSlip.getState().pick).toBeNull();
    vi.useRealTimers();
  });

  it("asks visitors to log in", () => {
    open();
    renderApp(<SlipBox />);
    expect(screen.getByRole("link", { name: "Log in to bet" })).toHaveAttribute("href", "/login");
  });
});
