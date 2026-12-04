import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SlipBox } from "@/components/exchange/slip-box";
import { usersApi } from "@/lib/api/endpoints";
import { useSlip } from "@/stores/slip";
import { renderApp, resetSlip, testUser, testWallet } from "@/test/utils";
import { StakeSettings } from "./stake-settings";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }));

const save = vi.spyOn(usersApi, "preferences");

beforeEach(() => {
  save.mockReset();
  resetSlip();
});

describe("stake settings", () => {
  it("is read-only until Edit, then saves ten stakes in minor units", async () => {
    const user = userEvent.setup();
    const me = testUser();
    save.mockResolvedValue(me);
    renderApp(<StakeSettings />, { user: me });
    const first = screen.getByLabelText("Stake button 1");
    expect(first).toHaveAttribute("readonly");
    await user.click(screen.getByRole("button", { name: "Edit" }));
    await user.clear(first);
    await user.type(first, "250");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
    const presets = save.mock.calls[0]?.[0].stakePresets;
    expect(presets).toHaveLength(10);
    expect(presets?.[0]).toBe(250_00);
  });

  it("won't save a stake that isn't a whole number in range", async () => {
    const user = userEvent.setup();
    renderApp(<StakeSettings />, { user: testUser() });
    await user.click(screen.getByRole("button", { name: "Edit" }));
    const field = screen.getByLabelText("Stake button 2");
    await user.clear(field);
    await user.type(field, "12.5");
    expect(screen.getByRole("alert")).toHaveTextContent("whole number");
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  });
});

describe("bet slip quick stakes", () => {
  it("uses the first six of the user's own presets", () => {
    useSlip.getState().open({
      marketId: "m1", selectionId: "a", matchId: "x1", matchTitle: "x", marketLabel: "Match Odds", selectionName: "India", side: "BACK", fancy: null, odds: 200,
      minStake: 100, maxStake: 5_000_000, marketStatus: "OPEN", suspendReason: null,
    });
    const me = testUser({ stakePresets: [5, 10, 15, 20, 25, 30, 35, 40, 45, 50].map((t) => t * 100) });
    renderApp(<SlipBox />, { user: me, wallet: testWallet });
    expect(screen.getByRole("button", { name: "+5" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "+30" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "+35" })).not.toBeInTheDocument();
  });
});
