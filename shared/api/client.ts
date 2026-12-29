import type { z } from "zod";
import { ApiProblemError, parseApiError } from "./errors.ts";

export interface ApiRequestOptions<T> {
  path: string;
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  headers?: HeadersInit;
  signal?: AbortSignal;
  schema: z.ZodType<T>;
}

const FIXED_ORIGIN = "https://origin.invalid";

function normalizeRequestPath(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  for (let i = 0; i < normalized.length; i += 1) {
    const code = normalized.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) {
      throw new Error("API request path must not contain control characters.");
    }
  }
  if (normalized.includes("\\") || normalized.startsWith("//") || normalized.includes("#")) {
    throw new Error(
      "API request path must be a safe single-slash relative path without fragments.",
    );
  }
  const parsed = new URL(normalized, FIXED_ORIGIN);
  if (parsed.origin !== FIXED_ORIGIN) {
    throw new Error("API request path must not change request origin.");
  }
  return normalized;
}

function generateRequestId(): string {
  // randomUUID is missing on plain HTTP, for example a phone opening the dev server by IP address.
  return crypto.randomUUID?.() ?? `req-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export async function apiRequest<T>(options: ApiRequestOptions<T>): Promise<T> {
  // `/api` is served from the same origin as the page, in development through the Vite proxy.
  const path = normalizeRequestPath(options.path);

  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json, application/problem+json");
  // Cloudflare Access then answers an expired session with 401. Without it, Access redirects to its
  // login page on another origin, which fetch reports like a lost network.
  headers.set("X-Requested-With", "XMLHttpRequest");
  const existingRequestId = headers.get("X-Request-ID")?.trim();
  const effectiveRequestId = existingRequestId || generateRequestId();
  if (!existingRequestId) {
    headers.set("X-Request-ID", effectiveRequestId);
  }
  if (options.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(path, {
      method: options.method ?? "GET",
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new ApiProblemError(
      {
        type: "about:blank",
        title: "Network Error",
        status: 0,
        detail: error instanceof Error ? error.message : "Unable to reach the API server.",
        request_id: effectiveRequestId,
      },
      effectiveRequestId,
    );
  }

  if (!response.ok) {
    throw await parseApiError(response, effectiveRequestId);
  }

  const bodyText = await response.text();
  if (bodyText.trim() === "") {
    return options.schema.parse(undefined);
  }

  const data: unknown = JSON.parse(bodyText);
  return options.schema.parse(data);
}
