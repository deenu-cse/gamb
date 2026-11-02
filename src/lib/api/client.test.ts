import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const fetchMock = vi.fn();

async function calledUrl(): Promise<unknown> {
  vi.resetModules();
  const { api } = await import("./client");
  await api.get("/api/matches", { bucket: "live" });
  return fetchMock.mock.calls[0]?.[0];
}

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockImplementation(() => Promise.resolve(new Response(JSON.stringify({ success: true, data: [], error: null, meta: {} }))));
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("API base URL", () => {
  it("calls the backend directly by default", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.example.com/");
    expect(await calledUrl()).toBe("https://api.example.com/api/matches?bucket=live");
  });

  it("stays on this site's own domain in proxy mode, so the browser keeps the login cookies", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "https://gambknd.onrender.com");
    vi.stubEnv("NEXT_PUBLIC_API_PROXY", "1");
    expect(await calledUrl()).toBe(`${window.location.origin}/api/matches?bucket=live`);
  });
});
