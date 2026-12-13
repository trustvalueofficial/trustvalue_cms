import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  ACCESS_COOKIE,
  BackendUser,
  callBackend,
  REFRESH_COOKIE,
} from "../../../../lib/backend-client";

export async function GET() {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_COOKIE)?.value;
  const refreshToken = cookieStore.get(REFRESH_COOKIE)?.value;

  if (accessToken) {
    const meRes = await callBackend<{ user: BackendUser }>(
      "/api/v1/auth/me",
      { method: "GET" },
      accessToken,
    ).catch(() => null);

    if (meRes && meRes.status === 200 && meRes.body.success && meRes.body.data?.user) {
      return NextResponse.json({ success: true, data: { user: meRes.body.data.user } });
    }
  }

  if (refreshToken) {
    const refRes = await callBackend<{
      user: BackendUser;
      accessToken: string;
      refreshToken: string;
      expiresInSeconds: number;
    }>("/api/v1/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refreshToken }),
    }).catch(() => null);

    if (refRes && refRes.status === 200 && refRes.body.success && refRes.body.data) {
      const response = NextResponse.json({
        success: true,
        data: { user: refRes.body.data.user },
      });
      const isProd = process.env.NODE_ENV === "production";
      response.cookies.set(ACCESS_COOKIE, refRes.body.data.accessToken, {
        httpOnly: true,
        secure: isProd,
        sameSite: "lax",
        path: "/",
        maxAge: refRes.body.data.expiresInSeconds,
      });
      response.cookies.set(REFRESH_COOKIE, refRes.body.data.refreshToken, {
        httpOnly: true,
        secure: isProd,
        sameSite: "lax",
        path: "/",
        maxAge: 30 * 24 * 60 * 60,
      });
      return response;
    }
  }

  return NextResponse.json(
    { success: false, message: "Not authenticated", code: "UNAUTHORIZED" },
    { status: 401 },
  );
}
