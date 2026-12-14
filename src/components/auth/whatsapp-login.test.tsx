import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { WhatsAppSection } from "@/components/profile/whatsapp-section";
import { ApiError } from "@/lib/api/client";
import { authApi, statusApi, usersApi } from "@/lib/api/endpoints";
import type { PlatformStatus, User, UserWhatsapp, WhatsAppStatus } from "@/lib/api/types";
import { formatPhone, looksLikePhone, waLink, whatsappProblem } from "@/lib/whatsapp";
import { renderApp, testUser } from "@/test/utils";
import { WhatsAppLogin } from "./whatsapp-login";

const nav = vi.hoisted(() => ({ replace: vi.fn(), refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: nav.replace, refresh: nav.refresh, push: vi.fn() }) }));
vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }));

const SANDBOX: WhatsAppStatus = { enabled: true, loginEnabled: true, mode: "sandbox", number: "+14155238886", sandboxJoinCode: "join silver-tiger" };
const status = (whatsapp?: WhatsAppStatus): PlatformStatus => ({
  maintenance: { enabled: false, message: "" },
  supportWhatsapp: "",
  providerMode: "live",
  unitsPerToken: 100,
  serverTime: "2026-12-14T00:00:00Z",
  ...(whatsapp ? { whatsapp } : {}),
});
const sent = { to: "+91 98•••••210", expiresInSec: 300, resendInSec: 30 };
const PREFS = { matchReminders: true, matchResults: true, securityAlerts: true, bonusReminders: true };
const withWhatsapp = (wa: Partial<UserWhatsapp>, over: Partial<User> = {}): User => ({ ...testUser(), whatsapp: { phone: null, optIn: false, optedOut: false, prefs: PREFS, ...wa }, ...over });

const getStatus = vi.spyOn(statusApi, "get");
const start = vi.spyOn(authApi, "whatsappStart");
const verify = vi.spyOn(authApi, "whatsappVerify");
const signup = vi.spyOn(authApi, "whatsappSignup");
const linkStart = vi.spyOn(usersApi, "whatsappStart");
const linkVerify = vi.spyOn(usersApi, "whatsappVerify");
const update = vi.spyOn(usersApi, "whatsappUpdate");
const unlink = vi.spyOn(usersApi, "whatsappUnlink");

beforeEach(() => {
  for (const m of [getStatus, start, verify, signup, linkStart, linkVerify, update, unlink, nav.replace, nav.refresh]) m.mockReset();
  getStatus.mockResolvedValue(status(SANDBOX));
});

async function openAndSendCode(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole("button", { name: /Continue with WhatsApp/ }));
  await user.type(screen.getByLabelText("WhatsApp number"), "98765 43210");
  await user.click(screen.getByRole("button", { name: "Send code on WhatsApp" }));
}

describe("WhatsApp helpers", () => {
  it("formats numbers, builds wa.me links and reads why a code didn't arrive", () => {
    expect(formatPhone("+919876543210")).toBe("+91 98765 43210");
    expect(formatPhone("+14155238886")).toBe("+1 415 523 8886");
    expect(waLink("+14155238886", "join silver-tiger")).toBe("https://wa.me/14155238886?text=join%20silver-tiger");
    expect(looksLikePhone("98765 43210")).toBe(true);
    expect(looksLikePhone("+91 98765-43210")).toBe(true);
    expect(looksLikePhone("12345")).toBe(false);
    const err = new ApiError(422, "WHATSAPP_NOT_REACHABLE", "First send…", { reason: "not_joined", number: "+14155238886", joinCode: "join silver-tiger" });
    expect(whatsappProblem(err)).toEqual({ reason: "not_joined", number: "+14155238886", joinCode: "join silver-tiger" });
    expect(whatsappProblem(new Error("nope"))).toBeNull();
  });
});

describe("Continue with WhatsApp", () => {
  it("stays hidden while the server has WhatsApp login off, or has no WhatsApp at all", async () => {
    getStatus.mockResolvedValue(status({ ...SANDBOX, loginEnabled: false }));
    const { unmount } = renderApp(<WhatsAppLogin next={null} />);
    await waitFor(() => expect(getStatus).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("button", { name: /WhatsApp/ })).not.toBeInTheDocument();
    unmount();

    getStatus.mockResolvedValue(status());
    renderApp(<WhatsAppLogin next={null} />);
    await waitFor(() => expect(getStatus).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole("button", { name: /WhatsApp/ })).not.toBeInTheDocument();
  });

  it("signs up a new number: number, code, then name and email", async () => {
    const user = userEvent.setup();
    start.mockResolvedValue(sent);
    verify.mockResolvedValue({ needsSignup: true, signupToken: "ticket-1", phone: "+919876543210" });
    signup.mockResolvedValue({ user: testUser() });
    renderApp(<WhatsAppLogin next="/wallet" />);

    await user.click(await screen.findByRole("button", { name: /Continue with WhatsApp/ }));
    expect(screen.getByText(/join our WhatsApp test number/)).toBeInTheDocument();
    await user.type(screen.getByLabelText("WhatsApp number"), "98765 43210");
    await user.click(screen.getByRole("button", { name: "Send code on WhatsApp" }));
    expect(start).toHaveBeenCalledWith("98765 43210");

    expect(await screen.findByText("+91 98•••••210")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Send again in \d+s/ })).toBeDisabled();
    await user.type(screen.getByLabelText("Code"), "123456");
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(verify).toHaveBeenCalledWith("98765 43210", "123456");

    await user.type(await screen.findByLabelText("Name"), "Phone Person");
    await user.type(screen.getByLabelText(/^Email/), "phone@example.com");
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Create account" }));
    await waitFor(() => expect(signup).toHaveBeenCalledWith({ signupToken: "ticket-1", name: "Phone Person", email: "phone@example.com", acceptTerms: true }));
    await waitFor(() => expect(nav.replace).toHaveBeenCalledWith("/wallet"));
  });

  it("logs straight in when the number already has an account", async () => {
    const user = userEvent.setup();
    start.mockResolvedValue(sent);
    verify.mockResolvedValue({ needsSignup: false, user: testUser(), accessExpiresInSec: 900 });
    renderApp(<WhatsAppLogin next={null} />);
    await openAndSendCode(user);
    await user.type(await screen.findByLabelText("Code"), "123456");
    await user.click(screen.getByRole("button", { name: "Continue" }));
    await waitFor(() => expect(nav.replace).toHaveBeenCalledWith("/"));
    expect(signup).not.toHaveBeenCalled();
  });

  it("shows how to join the sandbox when WhatsApp couldn't deliver", async () => {
    const user = userEvent.setup();
    start.mockRejectedValue(
      new ApiError(422, "WHATSAPP_NOT_REACHABLE", 'First send "join silver-tiger" to +14155238886 on WhatsApp, then try again.', {
        reason: "not_joined",
        number: "+14155238886",
        joinCode: "join silver-tiger",
      }),
    );
    renderApp(<WhatsAppLogin next={null} />);
    await openAndSendCode(user);
    expect(await screen.findByText("WhatsApp couldn't deliver your code yet.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Open WhatsApp with the message typed in/ })).toHaveAttribute("href", "https://wa.me/14155238886?text=join%20silver-tiger");
    expect(screen.getByLabelText("WhatsApp number")).toHaveValue("98765 43210");
  });

  it("checks the number and the code before asking the server", async () => {
    const user = userEvent.setup();
    start.mockResolvedValue(sent);
    renderApp(<WhatsAppLogin next={null} />);
    await user.click(await screen.findByRole("button", { name: /Continue with WhatsApp/ }));
    await user.type(screen.getByLabelText("WhatsApp number"), "12345");
    await user.click(screen.getByRole("button", { name: "Send code on WhatsApp" }));
    expect(await screen.findByText(/Enter your WhatsApp number/)).toBeInTheDocument();
    expect(start).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText("WhatsApp number"));
    await user.type(screen.getByLabelText("WhatsApp number"), "98765 43210");
    await user.click(screen.getByRole("button", { name: "Send code on WhatsApp" }));
    await user.type(await screen.findByLabelText("Code"), "12ab");
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect(await screen.findByText("Enter the 6-digit code")).toBeInTheDocument();
    expect(verify).not.toHaveBeenCalled();
  });
});

describe("WhatsApp on the profile", () => {
  it("links a number with a code from WhatsApp", async () => {
    const user = userEvent.setup();
    linkStart.mockResolvedValue(sent);
    linkVerify.mockResolvedValue(withWhatsapp({ phone: "+919876543210", optIn: true }));
    renderApp(<WhatsAppSection user={withWhatsapp({})} />);
    await user.type(await screen.findByLabelText("WhatsApp number"), "98765 43210");
    await user.click(screen.getByRole("button", { name: "Send code to link" }));
    await user.type(await screen.findByLabelText("Code"), "654321");
    await user.click(screen.getByRole("button", { name: "Link number" }));
    await waitFor(() => expect(linkVerify).toHaveBeenCalledWith("98765 43210", "654321"));
    expect(toast.success).toHaveBeenCalledWith("WhatsApp linked", expect.anything());
  });

  it("is hidden when the server has no WhatsApp and nothing is linked", async () => {
    getStatus.mockResolvedValue(status());
    renderApp(<WhatsAppSection user={withWhatsapp({})} />);
    await waitFor(() => expect(getStatus).toHaveBeenCalled());
    expect(screen.queryByText("WhatsApp")).not.toBeInTheDocument();
  });

  it("switches alerts, and keeps the number when it is the only way to log in", async () => {
    const user = userEvent.setup();
    update.mockResolvedValue(withWhatsapp({ phone: "+919876543210", optIn: true, prefs: { ...PREFS, matchReminders: false } }));
    renderApp(<WhatsAppSection user={withWhatsapp({ phone: "+919876543210", optIn: true }, { hasPassword: false, googleLinked: false })} />);
    expect(await screen.findByText("+91 98765 43210")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove" })).toBeDisabled();
    expect(screen.getByText(/Set a password below before removing it/)).toBeInTheDocument();
    await user.click(screen.getByRole("switch", { name: /Match reminders/ }));
    await waitFor(() => expect(update).toHaveBeenCalledWith({ prefs: { matchReminders: false } }));
  });

  it("explains alerts are off after STOP, and removes the number", async () => {
    const user = userEvent.setup();
    unlink.mockResolvedValue(withWhatsapp({}));
    renderApp(<WhatsAppSection user={withWhatsapp({ phone: "+919876543210", optIn: false, optedOut: true })} />);
    expect(await screen.findByText(/You replied STOP on WhatsApp/)).toBeInTheDocument();
    expect(screen.queryByRole("switch", { name: /Match reminders/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(unlink).toHaveBeenCalledTimes(1));
  });
});
