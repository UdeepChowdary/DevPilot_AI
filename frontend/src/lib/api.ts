export const API_BASE_URL =
  (process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000").replace(/\/+$/, "");

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  formData?: FormData;
  geminiKey?: string;
  githubToken?: string;
  idToken?: string | null;
  signal?: AbortSignal;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function buildHeaders(opts: RequestOptions): HeadersInit {
  const headers: Record<string, string> = {};
  if (!opts.formData && opts.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (opts.idToken) {
    headers["Authorization"] = `Bearer ${opts.idToken}`;
  }
  if (opts.geminiKey?.trim()) {
    headers["X-Gemini-Api-Key"] = opts.geminiKey.trim();
  }
  if (opts.githubToken?.trim()) {
    headers["X-GitHub-Token"] = opts.githubToken.trim();
  }
  return headers;
}

export async function apiRequest<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  const res = await fetch(url, {
    method: opts.method || (opts.body !== undefined || opts.formData ? "POST" : "GET"),
    headers: buildHeaders(opts),
    body: opts.formData ? opts.formData : opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    signal: opts.signal,
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const errJson = (await res.json()) as { detail?: string };
      if (errJson?.detail) detail = errJson.detail;
    } catch {
      // ignore non-JSON body
    }
    throw new ApiError(detail, res.status);
  }
  return (await res.json()) as T;
}

export async function apiDownloadBlob(path: string, opts: RequestOptions, fallbackFilename: string): Promise<void> {
  const url = `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  const res = await fetch(url, {
    method: opts.method || "POST",
    headers: buildHeaders(opts),
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    signal: opts.signal,
  });
  if (!res.ok) {
    let detail = `Export failed (${res.status})`;
    try {
      const errJson = (await res.json()) as { detail?: string };
      if (errJson?.detail) detail = errJson.detail;
    } catch {
      // ignore
    }
    throw new ApiError(detail, res.status);
  }
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = fallbackFilename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}
