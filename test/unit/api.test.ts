import { ApiError, apiRequest, NetworkError, SLOW_TIMEOUT_MS } from "@/lib/api";

// A fetch that only settles when aborted, like a sleeping server.
function hangingFetch() {
  return jest.fn(
    (_url: string, init: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init.signal?.addEventListener("abort", () => reject(new Error("aborted")));
      }),
  );
}

const jsonResponse = (status: number, body: unknown) =>
  ({ ok: status < 400, status, text: async () => JSON.stringify(body) }) as Response;

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

it("gives up after 10 seconds by default", async () => {
  global.fetch = hangingFetch() as unknown as typeof fetch;
  const req = apiRequest("GET", "/me");
  const assertion = expect(req).rejects.toBeInstanceOf(NetworkError);
  jest.advanceTimersByTime(10_000);
  await assertion;
});

it("waits longer when asked, for a server that is waking up", async () => {
  global.fetch = hangingFetch() as unknown as typeof fetch;
  let settled = false;
  const req = apiRequest("POST", "/auth/login", { body: {}, timeoutMs: SLOW_TIMEOUT_MS }).finally(() => (settled = true));
  const assertion = expect(req).rejects.toBeInstanceOf(NetworkError);

  jest.advanceTimersByTime(30_000);
  await Promise.resolve();
  expect(settled).toBe(false);

  jest.advanceTimersByTime(SLOW_TIMEOUT_MS);
  await assertion;
});

it("passes the server's error message through", async () => {
  global.fetch = jest.fn(async () => jsonResponse(409, { error: "An account with this email already exists." })) as unknown as typeof fetch;
  await expect(apiRequest("POST", "/auth/register", { body: {} })).rejects.toEqual(
    new ApiError(409, "An account with this email already exists."),
  );
});

it("sends JSON with the token and returns the parsed body", async () => {
  const fetchMock = jest.fn(async () => jsonResponse(200, { ok: true }));
  global.fetch = fetchMock as unknown as typeof fetch;
  await expect(apiRequest("PUT", "/profile", { body: { goal: "lose" }, token: "t" })).resolves.toEqual({ ok: true });
  const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
  expect(init.headers).toMatchObject({ Authorization: "Bearer t", "Content-Type": "application/json" });
  expect(init.body).toBe(JSON.stringify({ goal: "lose" }));
});
