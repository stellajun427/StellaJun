export class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

export function apiBaseUrl(apiUrl?: string): string {
  const configuredUrl = apiUrl?.trim() || process.env.NEXT_PUBLIC_API_URL?.trim();
  const baseUrl = configuredUrl || (process.env.NODE_ENV === "development"
    ? `http://${window.location.hostname}:8080`
    : undefined);
  if (!baseUrl) throw new Error("백엔드 API 주소가 설정되지 않았습니다.");
  return baseUrl.replace(/\/+$/, "");
}

export async function api<T>(path: string, body?: object, apiUrl?: string): Promise<T> {
  return request<T>(body ? "POST" : "GET", path, body, apiUrl);
}

export async function apiDelete<T>(path: string, apiUrl?: string): Promise<T> {
  return request<T>("DELETE", path, undefined, apiUrl);
}

async function request<T>(method: string, path: string, body?: object, apiUrl?: string): Promise<T> {
  const response = await fetch(`${apiBaseUrl(apiUrl)}${path}`, {
    method,
    credentials: "include",
    ...(body instanceof FormData ? { body } : body && {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  }).catch(() => {
    throw new Error("백엔드에 연결할 수 없습니다.");
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new ApiError(response.status, typeof error.detail === "string"
      ? error.detail : "요청을 처리하지 못했습니다.");
  }
  return response.json();
}
