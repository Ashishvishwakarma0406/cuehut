// 

import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import JWT_SECRET from "@/lib/jwt-config";

/** sanitize username portion (only allowed chars, lowercase, max len) */
function sanitizeUsernamePart(part) {
  return String(part || "")
    .replace(/[^a-zA-Z0-9-_]/g, "")
    .toLowerCase()
    .slice(0, 32) || "user";
}

/** ensure username is unique by appending numbers when needed */
async function generateUniqueUsername(base) {
  let username = base;
  let i = 0;
  while (true) {
    const exists = await prisma.user.findUnique({ where: { username } });
    if (!exists) return username;
    i += 1;
    username = `${base}${i}`;
    if (i > 1000) throw new Error("Unable to generate unique username");
  }
}

export async function GET(req) {
  try {
    const url = new URL(req.url);
    const code = url.searchParams.get("code");
    const error = url.searchParams.get("error");

    // Production: use NEXT_PUBLIC_BASE_URL (set in Cloud Run)
    // Development: fallback to request origin
    const baseUrl =
      process.env.NEXT_PUBLIC_BASE_URL ||
      new URL(req.url).origin;
    const redirectUri = `${baseUrl}/api/oauth/google/callback`;

    if (error) {
      console.error("Google returned error:", error);
      // redirect to home with query marker
      return NextResponse.redirect(new URL(`/?oauth_error=${encodeURIComponent(error)}`, baseUrl));
    }

    if (!code) {
      return NextResponse.json({ error: "Missing code parameter" }, { status: 400 });
    }

    // Exchange authorization code for tokens
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      const txt = await tokenRes.text().catch(() => "");
      console.error("Token exchange failed:", txt);
      return NextResponse.json({ error: "Token exchange failed" }, { status: 500 });
    }

    const tokenJson = await tokenRes.json();
    const accessToken = tokenJson.access_token;
    if (!accessToken) {
      console.error("No access_token in token response:", tokenJson);
      return NextResponse.json({ error: "No access token returned" }, { status: 500 });
    }

    // Fetch Google profile
    const profileRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!profileRes.ok) {
      const txt = await profileRes.text().catch(() => "");
      console.error("Failed to fetch Google profile:", txt);
      return NextResponse.json({ error: "Failed to fetch profile" }, { status: 500 });
    }

    const profile = await profileRes.json();
    const email = profile.email;
    const name = profile.name || profile.given_name || "";
    if (!email) {
      console.error("Google profile missing email:", profile);
      return NextResponse.json({ error: "Google profile missing email" }, { status: 400 });
    }

    // Find existing user by email
    let user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      // Extract username from email prefix and ensure uniqueness
      const prefix = sanitizeUsernamePart(email.split("@")[0]);
      const username = await generateUniqueUsername(prefix);

      // create a random password because your schema requires it
      const randomPw = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
      const hashed = await bcrypt.hash(randomPw, 12);

      user = await prisma.user.create({
        data: {
          name: name || username,
          username,
          email,
          password: hashed,
        },
      });
    }

    // Issue JWT
    // JWT_SECRET is validated on import via jwt-config.js
    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: "7d" });

    // Set cookie and redirect to home (or /dashboard)
    const res = NextResponse.redirect(new URL("/", baseUrl));
    res.cookies.set({
      name: "token",
      value: token,
      httpOnly: true,
      path: "/",
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 7 * 24 * 60 * 60,
    });

    return res;
  } catch (err) {
    console.error("Google callback error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
