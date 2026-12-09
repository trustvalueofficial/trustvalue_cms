import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { ACCESS_COOKIE, BACKEND_API_URL } from "../../../../lib/backend-client";

const ALLOWED_PREFIXES = ["health/", "api/v1/cms/", "api/v1/public/", "api/v1/auth/"];

async function proxyRequest(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  const joined = path.join("/");
  if (!ALLOWED_PREFIXES.some((prefix) => joined.startsWith(prefix))) {
    return NextResponse.json(
      { success: false, message: "Disallowed proxy path", code: "FORBIDDEN" },
      { status: 403 },
    );
  }

  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_COOKIE)?.value;
  const targetUrl = `${BACKEND_API_URL}/${joined}${req.nextUrl.search}`;

  try {
    const bodyText =
      req.method === "GET" || req.method === "HEAD" ? undefined : await req.text();

    const upstream = await fetch(targetUrl, {
      method: req.method,
      headers: {
        "Content-Type": "application/json",
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      ...(bodyText ? { body: bodyText } : {}),
      cache: "no-store",
    });

    const json = await upstream.json().catch(() => ({
      success: false,
      message: "Invalid backend response",
    }));

    return NextResponse.json(json, { status: upstream.status });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : "Backend unreachable",
        code: "BACKEND_UNAVAILABLE",
      },
      { status: 503 },
    );
  }
}

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
) {
  return proxyRequest(req, ctx);
}

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
) {
  return proxyRequest(req, ctx);
}

export async function PUT(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
) {
  return proxyRequest(req, ctx);
}

export async function PATCH(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
) {
  return proxyRequest(req, ctx);
}

export async function DELETE(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
) {
  return proxyRequest(req, ctx);
}
