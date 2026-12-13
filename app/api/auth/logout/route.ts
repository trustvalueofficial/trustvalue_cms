import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ACCESS_COOKIE, callBackend, REFRESH_COOKIE } from "../../../../lib/backend-client";

export async function POST() {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get(REFRESH_COOKIE)?.value;

  if (refreshToken) {
    await callBackend("/api/v1/auth/logout", {
      method: "POST",
      body: JSON.stringify({ refreshToken }),
    }).catch(() => undefined);
  }

  const response = NextResponse.json({ success: true, message: "Logged out" });
  response.cookies.delete(ACCESS_COOKIE);
  response.cookies.delete(REFRESH_COOKIE);
  return response;
}
