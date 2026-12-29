import { afterEach, expect, it, vi } from "vitest";
import { z } from "zod";
import { apiRequest } from "../../../../shared/api/client.ts";

const anything = z.unknown();

function mockFetch(respond: () => Response): ReturnType<typeof vi.fn<typeof fetch>> {
  const mock = vi.fn<typeof fetch>(async () => respond());
  vi.stubGlobal("fetch", mock);
  return mock;
}

afterEach(() => vi.unstubAllGlobals());

it("calls the same origin with a request ID and validates the response", async () => {
  const mock = mockFetch(() => Response.json({ page: "2" }));

  const data = await apiRequest({
    path: "/api/v1/items?page=2",
    schema: z.object({ page: z.string() }),
  });

  expect(data).toEqual({ page: "2" });
  const [url, init] = mock.mock.calls[0] ?? [];
  expect(url).toBe("/api/v1/items?page=2");
  expect(new Headers(init?.headers).get("X-Request-ID")).toBeTruthy();
  expect(new Headers(init?.headers).get("X-Requested-With")).toBe("XMLHttpRequest");
  await expect(
    apiRequest({ path: "/api/v1/items", schema: z.object({ page: z.number() }) }),
  ).rejects.toThrow(z.ZodError);
});

it.each([() => new Response(null, { status: 204 }), () => new Response("", { status: 200 })])(
  "accepts an empty response",
  async (respond) => {
    mockFetch(respond);
    expect(await apiRequest({ path: "/api/v1/reset", method: "POST", schema: z.undefined() })).toBe(
      undefined,
    );
  },
);

it.each(["//other.invalid/x", "/\\other.invalid/x", "/api/v1/items#x", "/api\n/x"])(
  "refuses the path %j",
  async (path) => {
    const mock = mockFetch(() => Response.json({}));
    await expect(apiRequest({ path, schema: anything })).rejects.toThrow(/API request path/);
    expect(mock).not.toHaveBeenCalled();
  },
);

it("turns problem+json into ApiProblemError", async () => {
  mockFetch(() =>
    Response.json(
      { title: "Unprocessable Content", status: 422, request_id: "req-422", errors: [{}] },
      { status: 422, headers: { "content-type": "application/problem+json" } },
    ),
  );
  await expect(
    apiRequest({ path: "/api/v1/items", method: "POST", body: {}, schema: anything }),
  ).rejects.toMatchObject({ status: 422, requestId: "req-422", problem: { errors: [{}] } });
});

it("reports an expired Cloudflare Access session as 401, not as a lost network", async () => {
  mockFetch(() => new Response("<html></html>", { status: 401 }));
  await expect(apiRequest({ path: "/api/v1/admin/x", schema: anything })).rejects.toMatchObject({
    status: 401,
  });
});

it("reports a network failure as status 0 with the caller's request ID", async () => {
  mockFetch(() => {
    throw new TypeError("Failed to fetch");
  });
  await expect(
    apiRequest({ path: "/api/v1/x", headers: { "X-Request-ID": "trace-99" }, schema: anything }),
  ).rejects.toMatchObject({ status: 0, requestId: "trace-99" });
});
