import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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
const signedIn = { user: testUser(), wallet: testWallet };
const match = { title: "India v NZ", teams: [] };
const odds = () => market({ selections: [selection(), selection({ id: "b", name: "NZ", odds: 210, layOdds: 214, teamKey: "nz" })] });

beforeEach(() => {
  place.mockReset();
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
  it("lists sessions as No / Yes with the run and rates, and picks a back on that side", async () => {
    const user = userEvent.setup();
    const session = market({
      id: "s1", type: "SESSION_RUNS", name: "India Overs 1–6 Runs", lineX10: 455, line: "45.5", betDelayMs: 3000,
      selections: [selection({ id: "yes", name: "Yes", odds: 190, layOdds: null }), selection({ id: "no", name: "No", odds: 210, layOdds: null })],
    });
    renderApp(<FancyTable markets={[session]} match={{ title: "India v NZ", teams: [{ key: "india", name: "India", shortName: "IND", logoUrl: null }] }} />, signedIn);
    expect(screen.getByText("6 Over Runs IND")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "No under 46 at rate 110" }));
    expect(useSlip.getState().pick).toMatchObject({ marketId: "s1", selectionId: "no", side: "BACK", odds: 210, fancy: { run: 46, yes: false }, selectionName: "No 46" });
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
    open({ side: "BACK", odds: 190, fancy: { run: 46, yes: true }, selectionName: "Yes 46" });
    renderApp(<SlipBox />, signedIn);
    expect(screen.getByText("46 / 90")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Raise odds" })).not.toBeInTheDocument();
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
