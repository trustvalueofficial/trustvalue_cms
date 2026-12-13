import { cookies } from "next/headers";

export const BACKEND_API_URL =
  process.env.TRUSTVALUE_API_URL || "http://127.0.0.1:8080";

export const ACCESS_COOKIE = "tv_cms_access";
export const REFRESH_COOKIE = "tv_cms_refresh";

export interface BackendUser {
  id: string;
  email: string;
  fullName: string;
  role: string;
  permissions: string[];
}

export interface BackendApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  code?: string;
  meta?: Record<string, unknown>;
  errors?: Array<{ field?: string; message: string }>;
}

export async function callBackend<T = unknown>(
  path: string,
  init: RequestInit = {},
  accessToken?: string,
): Promise<{ status: number; body: BackendApiResponse<T> }> {
  const res = await fetch(`${BACKEND_API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...(init.headers || {}),
    },
    cache: "no-store",
  });

  const body = (await res.json().catch(() => ({
    success: false,
    message: `Backend returned status ${res.status}`,
    code: "BACKEND_PARSE_ERROR",
  }))) as BackendApiResponse<T>;

  return { status: res.status, body };
}

export async function getServerSessionUser(): Promise<BackendUser | null> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_COOKIE)?.value;
  if (!accessToken) {
    return null;
  }
  try {
    const res = await callBackend<{ user: BackendUser }>(
      "/api/v1/auth/me",
      { method: "GET" },
      accessToken,
    );
    if (res.status === 200 && res.body.success && res.body.data?.user) {
      return res.body.data.user;
    }
    return null;
  } catch {
    return null;
  }
}
