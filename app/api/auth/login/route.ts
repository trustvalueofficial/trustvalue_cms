import { NextRequest, NextResponse } from "next/server";
import { ACCESS_COOKIE, callBackend, REFRESH_COOKIE } from "../../../../lib/backend-client";

interface LoginPayload {
  user: {
    id: string;
    email: string;
    fullName: string;
    role: string;
    permissions: string[];
  };
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const result = await callBackend<LoginPayload>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: body?.email,
        password: body?.password,
      }),
    });

    if (result.status !== 200 || !result.body.success || !result.body.data) {
      return NextResponse.json(result.body, { status: result.status });
    }

    const { user, accessToken, refreshToken, expiresInSeconds } = result.body.data;
    const response = NextResponse.json({
      success: true,
      message: "Signed in",
      data: { user },
    });

    const isProd = process.env.NODE_ENV === "production";
    response.cookies.set(ACCESS_COOKIE, accessToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: "lax",
      path: "/",
      maxAge: expiresInSeconds,
    });
    response.cookies.set(REFRESH_COOKIE, refreshToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: "lax",
      path: "/",
      maxAge: 30 * 24 * 60 * 60,
    });

    return response;
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : "Backend unavailable",
        code: "BACKEND_UNAVAILABLE",
      },
      { status: 503 },
    );
  }
}
