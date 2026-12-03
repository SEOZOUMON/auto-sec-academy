import { NextRequest, NextResponse } from "next/server";
import { memberCookie, signMemberSession } from "../../../lib/memberSession";

const noStore = { "Cache-Control": "private, no-store" };

function sameOrigin(request: NextRequest) {
  const site = request.headers.get("sec-fetch-site");
  if (site) return site === "same-origin";
  const origin = request.headers.get("origin");
  if (!origin || origin === request.nextUrl.origin) return true;
  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

function cookieOptions(request: NextRequest, maxAge: number) {
  return {
    maxAge, path: "/", httpOnly: true, sameSite: "lax" as const,
    secure: request.nextUrl.protocol === "https:" || request.headers.get("origin")?.startsWith("https:") === true,
  };
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return new NextResponse(null, { status: 403, headers: noStore });
  const token = request.headers.get("authorization")?.match(/^Bearer ([\w.-]+)$/i)?.[1];
  if (!token || token.length > 32_768) return new NextResponse(null, { status: 401, headers: noStore });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return new NextResponse(null, { status: 503, headers: noStore });

  let id: string;
  let expires: number;
  try {
    const auth = await fetch(`${url.replace(/\/+$/, "")}/auth/v1/user`, {
      headers: { apikey: key, Authorization: `Bearer ${token}` },
      cache: "no-store", signal: AbortSignal.timeout(8000),
    });
    if (!auth.ok) return new NextResponse(null, { status: auth.status < 500 ? 401 : 503, headers: noStore });
    const user = await auth.json();
    if (typeof user.id !== "string" || user.id.length > 64 || !user.id || user.is_anonymous) {
      return new NextResponse(null, { status: 401, headers: noStore });
    }
    id = user.id;
    const jwt = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));
    expires = jwt.exp;
    if (jwt.sub !== id || !Number.isSafeInteger(expires)) {
      return new NextResponse(null, { status: 401, headers: noStore });
    }
  } catch {
    return new NextResponse(null, { status: 503, headers: noStore });
  }
  const now = Math.floor(Date.now() / 1000);
  const maxAge = expires - now;
  if (maxAge <= 0) return new NextResponse(null, { status: 401, headers: noStore });
  const session = signMemberSession(id, expires);
  if (!session) return new NextResponse(null, { status: 503, headers: noStore });
  const response = new NextResponse(null, { status: 204, headers: noStore });
  response.cookies.set(memberCookie, session, cookieOptions(request, maxAge));
  return response;
}

export function DELETE(request: NextRequest) {
  if (!sameOrigin(request)) return new NextResponse(null, { status: 403, headers: noStore });
  const response = new NextResponse(null, { status: 204, headers: noStore });
  response.cookies.set(memberCookie, "", cookieOptions(request, 0));
  return response;
}
