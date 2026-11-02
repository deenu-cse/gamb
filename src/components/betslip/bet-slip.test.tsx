import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import { betsApi } from "@/lib/api/endpoints";
import type { Bet } from "@/lib/api/types";
import { useBetSlip } from "@/stores/betslip";
import { renderApp, resetSlip, slipSelection, testUser, testWallet } from "@/test/utils";
import { BetSlip } from "./bet-slip";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() }) }));

const place = vi.spyOn(betsApi, "place");
const signedIn = { user: testUser(), wallet: testWallet };
const placed = (status: Bet["status"] = "ACCEPTED") => ({ id: "b1", status }) as Bet;

beforeEach(() => {
  place.mockReset();
  resetSlip();
});

describe("BetSlip", () => {
  it("shows the empty state", () => {
    renderApp(<BetSlip />, signedIn);
    expect(screen.getByText("No picks yet")).toBeInTheDocument();
  });

  it("asks visitors to log in", () => {
    resetSlip([slipSelection()]);
    renderApp(<BetSlip />);
    expect(screen.getByRole("link", { name: "Log in to place bets" })).toHaveAttribute("href", "/login");
  });

  it("calculates returns and places a single with the accepted odds", async () => {
    const user = userEvent.setup();
    place.mockResolvedValue(placed());
    resetSlip([slipSelection()]);
    renderApp(<BetSlip />, signedIn);

    await user.type(screen.getByLabelText("Tokens to bet"), "100");
    expect(screen.getByText("You get if right").nextSibling).toHaveTextContent("185");

    await user.click(screen.getByRole("button", { name: "Place bet" }));
    await waitFor(() => expect(place).toHaveBeenCalledTimes(1));
    expect(place.mock.calls[0]?.[0]).toMatchObject({ legs: [{ marketId: "m1", selectionId: "a", odds: 185 }], stake: 100_00 });
    expect(place.mock.calls[0]?.[0].idempotencyKey).toMatch(/^[0-9a-f-]{36}$/);
    await waitFor(() => expect(useBetSlip.getState().selections).toHaveLength(0));
  });

  it("disables placing until there is a stake, and above the balance", async () => {
    const user = userEvent.setup();
    resetSlip([slipSelection()]);
    renderApp(<BetSlip />, signedIn);
    const btn = screen.getByRole("button", { name: "Place bet" });
    expect(btn).toBeDisabled();
    await user.type(screen.getByLabelText("Tokens to bet"), "5000");
    expect(screen.getByText(/You only have/)).toBeInTheDocument();
    expect(btn).toBeDisabled();
  });

  it("makes the user accept a price drop before placing", async () => {
    const user = userEvent.setup();
    resetSlip([slipSelection({ odds: 170, acceptedOdds: 185 })]);
    useBetSlip.setState({ stakes: { "m1:a": "10" } });
    renderApp(<BetSlip />, signedIn);
    expect(screen.getByRole("alert")).toHaveTextContent("Price changed");
    expect(screen.getByRole("button", { name: "Place bet" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Accept" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Place bet" })).toBeEnabled();
  });

  it("lets a price rise through when the user auto-accepts better odds", () => {
    resetSlip([slipSelection({ odds: 200, acceptedOdds: 185 })]);
    useBetSlip.setState({ stakes: { "m1:a": "10" } });
    renderApp(<BetSlip />, { user: testUser({ acceptBetterOdds: true }), wallet: testWallet });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Place bet" })).toBeEnabled();
  });

  it("applies new prices from an ODDS_CHANGED rejection and keeps the selection", async () => {
    const user = userEvent.setup();
    place.mockRejectedValue(new ApiError(409, "ODDS_CHANGED", "Odds have changed", { legs: [{ marketId: "m1", selectionId: "a", requested: 185, current: 175 }] }));
    resetSlip([slipSelection()]);
    useBetSlip.setState({ stakes: { "m1:a": "10" } });
    renderApp(<BetSlip />, signedIn);
    await user.click(screen.getByRole("button", { name: "Place bet" }));
    await waitFor(() => expect(useBetSlip.getState().selections[0]).toMatchObject({ odds: 175, acceptedOdds: 185 }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Price changed");
  });

  it("blocks placing while a selection's market is suspended", () => {
    resetSlip([slipSelection({ marketStatus: "SUSPENDED", suspendReason: "WICKET" })]);
    useBetSlip.setState({ stakes: { "m1:a": "10" } });
    renderApp(<BetSlip />, signedIn);
    expect(screen.getByText("Wicket!")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Place bet" })).toBeDisabled();
  });

  it("reuses the idempotency key when a retry follows a network failure", async () => {
    const user = userEvent.setup();
    place.mockRejectedValueOnce(new ApiError(0, "NETWORK_ERROR", "offline")).mockResolvedValueOnce(placed());
    resetSlip([slipSelection()]);
    useBetSlip.setState({ stakes: { "m1:a": "10" } });
    renderApp(<BetSlip />, signedIn);
    const btn = screen.getByRole("button", { name: "Place bet" });
    await user.click(btn);
    await waitFor(() => expect(place).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(btn).toBeEnabled());
    await user.click(btn);
    await waitFor(() => expect(place).toHaveBeenCalledTimes(2));
    expect(place.mock.calls[1]?.[0].idempotencyKey).toBe(place.mock.calls[0]?.[0].idempotencyKey);
  });

  describe("accumulator", () => {
    const two = () => [slipSelection({ marketId: "m1", matchId: "x1" }), slipSelection({ marketId: "m2", matchId: "x2", selectionId: "b", selectionName: "Kuwait", odds: 200, acceptedOdds: 200 })];

    it("combines odds and places one bet with every leg", async () => {
      const user = userEvent.setup();
      place.mockResolvedValue(placed());
      resetSlip(two());
      renderApp(<BetSlip />, signedIn);
      await user.click(screen.getByRole("tab", { name: "Combo bet" }));
      expect(screen.getByText("Combo price").nextSibling).toHaveTextContent("3.70");
      await user.type(screen.getByLabelText("Tokens to bet"), "10");
      expect(screen.getByText("You get if right").nextSibling).toHaveTextContent("37");
      await user.click(screen.getByRole("button", { name: "Place bet" }));
      await waitFor(() => expect(place).toHaveBeenCalledTimes(1));
      expect(place.mock.calls[0]?.[0].legs).toHaveLength(2);
      expect(place.mock.calls[0]?.[0].stake).toBe(10_00);
    });

    it("refuses legs from the same match", async () => {
      const user = userEvent.setup();
      resetSlip([slipSelection({ marketId: "m1" }), slipSelection({ marketId: "m2" })]);
      renderApp(<BetSlip />, signedIn);
      await user.click(screen.getByRole("tab", { name: "Combo bet" }));
      expect(screen.getByText(/must be from different matches/)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Place bet" })).toBeDisabled();
    });
  });
});
