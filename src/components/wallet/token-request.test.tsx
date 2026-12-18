import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { WhatsAppHelp, whatsappLink } from "@/components/support/whatsapp-help";
import { statusApi, tokenRequestsApi } from "@/lib/api/endpoints";
import type { PlatformStatus, TokenRequest } from "@/lib/api/types";
import { renderApp, testUser } from "@/test/utils";
import { amountProblem, TokenRequestCard } from "./token-request-card";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }));

const status = (supportWhatsapp: string): PlatformStatus => ({ maintenance: { enabled: false, message: "" }, supportWhatsapp, providerMode: "replay", unitsPerToken: 100, serverTime: "2026-12-01T00:00:00Z" });
const request = (over: Partial<TokenRequest> = {}): TokenRequest => ({ id: "r1", amount: 1_000_00, note: "", paymentMethod: "QR", utr: null, status: "PENDING", reason: null, createdAt: new Date().toISOString(), decidedAt: null, ...over });

const getStatus = vi.spyOn(statusApi, "get");
const list = vi.spyOn(tokenRequestsApi, "list");
const create = vi.spyOn(tokenRequestsApi, "create");
const paymentQr = vi.spyOn(tokenRequestsApi, "paymentQr");
const cancel = vi.spyOn(tokenRequestsApi, "cancel");

beforeEach(() => {
  for (const m of [getStatus, list, create, paymentQr, cancel]) m.mockReset();
  getStatus.mockResolvedValue(status("919876543210"));
  paymentQr.mockResolvedValue({ imageDataUrl: "data:image/png;base64,payment-qr", upiId: "", bankDetails: "" });
});

describe("WhatsApp help", () => {
  it("links to the team's number with a greeting, and only for a real number", () => {
    expect(whatsappLink("919876543210")).toBe("https://wa.me/919876543210?text=Hi%2C%20I%20need%20help%20with%20my%20Gamb%20account.");
    expect(whatsappLink("")).toBeNull();
    expect(whatsappLink("12ab")).toBeNull();
  });

  it("shows on the page when a number is set, and stays hidden when it isn't", async () => {
    const { unmount } = renderApp(<WhatsAppHelp />);
    const link = await screen.findByRole("link", { name: /Chat with us on WhatsApp/ });
    expect(link).toHaveAttribute("href", expect.stringContaining("wa.me/919876543210"));
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    unmount();

    getStatus.mockResolvedValue(status(""));
    renderApp(<WhatsAppHelp />);
    await waitFor(() => expect(getStatus).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole("link", { name: /WhatsApp/ })).not.toBeInTheDocument();
  });
});

describe("token request card", () => {
  it("checks the amount: whole tokens, 10 to 100,000", () => {
    expect(amountProblem(null)).toMatch(/Enter/);
    expect(amountProblem(12_50)).toMatch(/whole tokens/);
    expect(amountProblem(5_00)).toMatch(/at least 10/);
    expect(amountProblem(100_001_00)).toMatch(/at most/);
    expect(amountProblem(1_000_00)).toBeNull();
  });

  it("sends a quick amount in minor units with the note", async () => {
    const user = userEvent.setup();
    list.mockResolvedValue([]);
    create.mockResolvedValue(request());
    renderApp(<TokenRequestCard />, { user: testUser() });
    await user.click(await screen.findByRole("button", { name: "1,000" }));
    await user.type(screen.getByLabelText(/Message to the team/), "Ran out");
    const screenshot = new File(["payment"], "payment.png", { type: "image/png" });
    await user.upload(screen.getByLabelText("Payment screenshot"), screenshot);
    // The screenshot is read asynchronously; the button only enables once it's in.
    await waitFor(() => expect(screen.getByRole("button", { name: "Send request" })).toBeEnabled());
    await user.click(screen.getByRole("button", { name: "Send request" }));
    await waitFor(() => expect(create).toHaveBeenCalledWith(expect.objectContaining({ amount: 1_000_00, note: "Ran out", paymentProof: expect.stringMatching(/^data:image\/png;base64,/) })));
  });

  it("shows a waiting request instead of the form, and can cancel it", async () => {
    const user = userEvent.setup();
    list.mockResolvedValue([request()]);
    cancel.mockResolvedValue(request({ status: "CANCELLED" }));
    renderApp(<TokenRequestCard />, { user: testUser() });
    expect(await screen.findByText("Asked for 1,000 tokens")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Send request" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(cancel).toHaveBeenCalledWith("r1"));
  });

  it("tells the player why a request was declined", async () => {
    list.mockResolvedValue([request({ status: "REJECTED", reason: "You have plenty left", decidedAt: new Date().toISOString() })]);
    renderApp(<TokenRequestCard />, { user: testUser() });
    expect(await screen.findByText("Reason: You have plenty left")).toBeInTheDocument();
    expect(screen.getByText("Declined")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send request" })).toBeInTheDocument();
  });
});
