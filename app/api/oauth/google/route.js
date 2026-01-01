// app/api/oauth/google/route.js
import { NextResponse } from "next/server";

export async function GET(req) {
  try {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
      return NextResponse.json({ error: "Missing GOOGLE_CLIENT_ID" }, { status: 500 });
    }

    // Production: use NEXT_PUBLIC_BASE_URL (set in Cloud Run)
    // Development: fallback to request origin
    const baseUrl =
      process.env.NEXT_PUBLIC_BASE_URL ||
      new URL(req.url).origin;
    const redirectUri = `${baseUrl}/api/oauth/google/callback`;

    const scope = [
      "openid",
      "profile",
      "email",
      // optionally: "https://www.googleapis.com/auth/userinfo.profile",
      // optionally: "https://www.googleapis.com/auth/userinfo.email",
    ].join(" ");

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope,
      access_type: "offline",
      prompt: "select_account consent",
    });

    const url = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
    return NextResponse.redirect(url);
  } catch (err) {
    console.error("auth route error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
