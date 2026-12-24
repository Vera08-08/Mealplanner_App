import { act, renderHook, waitFor } from "@testing-library/react-native";
import React from "react";

import { SyncProvider, useSync } from "@/context/SyncContext";
import { ApiError, apiRequest, NetworkError } from "@/lib/api";

const mockSignOut = jest.fn();
let mockToken: string | null = "test-token";

jest.mock("@/context/AppContext", () => ({
  useApp: () => ({ token: mockToken, signOut: mockSignOut }),
}));

jest.mock("@/lib/api", () => {
  const actual = jest.requireActual("@/lib/api");
  return { ...actual, apiRequest: jest.fn() };
});

const request = apiRequest as jest.MockedFunction<typeof apiRequest>;

let n = 0;
function setup() {
  const account = `test-${++n}`; // fresh outbox per test
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <SyncProvider account={account}>{children}</SyncProvider>
  );
  return renderHook(() => useSync(), { wrapper });
}

/** Holds requests open until released, so the queue can be inspected mid-flight. */
function gate() {
  let release!: () => void;
  const promise = new Promise<void>((r) => (release = r));
  return { promise, release };
}

beforeEach(() => {
  mockToken = "test-token";
  mockSignOut.mockReset();
  request.mockReset();
  jest.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => jest.useRealTimers());

it("sends queued changes in order with the token, then reports synced", async () => {
  request.mockResolvedValue({});
  const { result } = await setup();
  await waitFor(() => expect(result.current.canPull).toBe(true));

  await act(() => {
    result.current.enqueue({ key: "a", method: "PUT", path: "/plan/2026-12-24/lunch", body: { x: 1 } });
    result.current.enqueue({ key: "b", method: "DELETE", path: "/plan/2026-12-24/dinner" });
  });

  await waitFor(() => expect(result.current.pending).toBe(0));
  expect(request.mock.calls).toEqual([
    ["PUT", "/plan/2026-12-24/lunch", { body: { x: 1 }, token: "test-token" }],
    ["DELETE", "/plan/2026-12-24/dinner", { body: undefined, token: "test-token" }],
  ]);
  expect(result.current.status).toBe("synced");
  expect(result.current.pullSignal).toBeGreaterThan(0);
});

it("keeps only the latest change for the same key", async () => {
  const first = gate();
  request.mockImplementationOnce(() => first.promise.then(() => ({})));
  request.mockResolvedValue({});
  const { result } = await setup();
  await waitFor(() => expect(result.current.canPull).toBe(true));

  // The first op goes out at once and is held; the next three queue behind it.
  await act(() => result.current.enqueue({ key: "warmup", method: "PUT", path: "/w" }));
  await waitFor(() => expect(request).toHaveBeenCalledTimes(1));
  await act(() => {
    result.current.enqueue({ key: "tick:eggs", method: "PUT", path: "/grocery/w/ticks/eggs" });
    result.current.enqueue({ key: "tick:eggs", method: "DELETE", path: "/grocery/w/ticks/eggs" });
    result.current.enqueue({ key: "tick:rice", method: "PUT", path: "/grocery/w/ticks/rice" });
  });
  expect(result.current.pending).toBe(3); // warmup + one eggs + rice
  expect(result.current.canPull).toBe(false);

  first.release();
  await waitFor(() => expect(result.current.pending).toBe(0));
  expect(request.mock.calls.map((c) => `${c[0]} ${c[1]}`)).toEqual([
    "PUT /w",
    "DELETE /grocery/w/ticks/eggs",
    "PUT /grocery/w/ticks/rice",
  ]);
});

it("keeps changes while offline and retries later", async () => {
  request.mockRejectedValueOnce(new NetworkError()).mockResolvedValue({});
  const { result } = await setup();
  await waitFor(() => expect(result.current.canPull).toBe(true));

  jest.useFakeTimers();
  await act(() => result.current.enqueue({ key: "a", method: "PUT", path: "/a" }));
  await waitFor(() => expect(result.current.status).toBe("offline"));
  expect(result.current.pending).toBe(1);

  await act(async () => {
    jest.advanceTimersByTime(15_000);
  });
  await waitFor(() => expect(result.current.pending).toBe(0));
  expect(request).toHaveBeenCalledTimes(2);
  expect(result.current.status).toBe("synced");
});

it.each([500, 503, 429])("treats HTTP %i as temporary", async (status) => {
  request.mockRejectedValue(new ApiError(status, "busy"));
  const { result } = await setup();
  await waitFor(() => expect(result.current.canPull).toBe(true));

  await act(() => result.current.enqueue({ key: "a", method: "PUT", path: "/a" }));
  await waitFor(() => expect(result.current.status).toBe("offline"));
  expect(result.current.pending).toBe(1);
});

it("drops a change the server rejects and carries on", async () => {
  request.mockRejectedValueOnce(new ApiError(400, "bad")).mockResolvedValue({});
  const { result } = await setup();
  await waitFor(() => expect(result.current.canPull).toBe(true));

  await act(() => {
    result.current.enqueue({ key: "bad", method: "PUT", path: "/bad" });
    result.current.enqueue({ key: "good", method: "PUT", path: "/good" });
  });
  await waitFor(() => expect(result.current.pending).toBe(0));
  expect(request).toHaveBeenCalledTimes(2);
  expect(console.warn).toHaveBeenCalledWith(expect.stringContaining("PUT /bad"));
});

it("signs out when the token is rejected", async () => {
  request.mockRejectedValue(new ApiError(401, "expired"));
  const { result } = await setup();
  await waitFor(() => expect(result.current.canPull).toBe(true));

  await act(() => result.current.enqueue({ key: "a", method: "PUT", path: "/a" }));
  await waitFor(() => expect(mockSignOut).toHaveBeenCalledTimes(1));
});

it("queues nothing when not signed in", async () => {
  mockToken = null;
  const { result } = await setup();
  await act(() => result.current.enqueue({ key: "a", method: "PUT", path: "/a" }));
  expect(result.current.pending).toBe(0);
  expect(result.current.canPull).toBe(false);
  expect(request).not.toHaveBeenCalled();
});
