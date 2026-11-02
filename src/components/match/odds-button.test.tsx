import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { qk } from "@/lib/query-keys";
import { useBetSlip } from "@/stores/betslip";
import { market, renderApp, resetSlip, selection, testUser } from "@/test/utils";
import { OddsButton } from "./odds-button";

beforeEach(() => resetSlip());

describe("OddsButton", () => {
  it("shows the price and toggles the selection in the slip", async () => {
    const user = userEvent.setup();
    renderApp(<OddsButton market={market()} selection={selection()} matchTitle="India v NZ" label="India" />);
    const btn = screen.getByRole("button", { name: /India at 1\.85/ });
    expect(btn).toHaveAttribute("aria-pressed", "false");

    await user.click(btn);
    expect(useBetSlip.getState().selections).toHaveLength(1);
    expect(useBetSlip.getState().selections[0]).toMatchObject({ marketId: "m1", selectionId: "a", odds: 185, acceptedOdds: 185 });
    expect(btn).toHaveAttribute("aria-pressed", "true");

    await user.click(btn);
    expect(useBetSlip.getState().selections).toHaveLength(0);
  });

  it("replaces the previous pick on the same market", async () => {
    const user = userEvent.setup();
    const m = market();
    renderApp(
      <>
        <OddsButton market={m} selection={selection()} matchTitle="x" label="India" />
        <OddsButton market={m} selection={selection({ id: "b", name: "NZ", odds: 210 })} matchTitle="x" label="NZ" />
      </>,
    );
    await user.click(screen.getByRole("button", { name: /India/ }));
    await user.click(screen.getByRole("button", { name: /NZ/ }));
    expect(useBetSlip.getState().selections.map((s) => s.selectionId)).toEqual(["b"]);
  });

  it("locks when the market is suspended or the selection inactive", async () => {
    const user = userEvent.setup();
    renderApp(<OddsButton market={market({ status: "SUSPENDED", suspendReason: "BALL" })} selection={selection()} matchTitle="x" label="India" />);
    const btn = screen.getByRole("button", { name: /India, suspended/ });
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute("data-state", "suspended");
    expect(btn).not.toHaveTextContent("1.85");
    await user.click(btn);
    expect(useBetSlip.getState().selections).toHaveLength(0);
  });

  it("marks closed markets as closed", () => {
    renderApp(<OddsButton market={market({ status: "CLOSED" })} selection={selection()} matchTitle="x" label="India" />);
    expect(screen.getByRole("button", { name: /India, closed/ })).toHaveAttribute("data-state", "closed");
  });

  it("flashes the direction of a price move, then clears", () => {
    vi.useFakeTimers();
    const client = new QueryClient();
    client.setQueryData(qk.me, null);
    const ui = (odds: number) => (
      <QueryClientProvider client={client}>
        <OddsButton market={market()} selection={selection({ odds })} matchTitle="x" label="India" />
      </QueryClientProvider>
    );
    const { rerender } = render(ui(185));
    const btn = () => screen.getByRole("button", { name: /India at/ });
    expect(btn()).not.toHaveAttribute("data-flash");
    rerender(ui(190));
    expect(btn()).toHaveAttribute("data-flash", "up");
    rerender(ui(180));
    expect(btn()).toHaveAttribute("data-flash", "down");
    act(() => vi.advanceTimersByTime(1600));
    expect(btn()).not.toHaveAttribute("data-flash");
    vi.useRealTimers();
  });

  it("uses the user's odds format", () => {
    renderApp(<OddsButton market={market()} selection={selection()} matchTitle="x" label="India" />, { user: testUser({ oddsFormat: "fractional" }) });
    expect(screen.getByRole("button", { name: /India at 17\/20/ })).toBeInTheDocument();
  });
});
