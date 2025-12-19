// app/api/user/login/route.js
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import prisma from "@/lib/prisma";
import JWT_SECRET from "@/lib/jwt-config";
import { sanitizeString } from "@/lib/validation";
import { getClientIdentifier, rateLimitMiddleware } from "@/lib/rateLimit";

function jsonError(message, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(req) {
  try {
    // ✅ RATE LIMITING
    const clientId = getClientIdentifier(req);
    const limit = rateLimitMiddleware(`login:${clientId}`, 5, 15 * 60 * 1000); // 5 requests per 15 minutes
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        { status: 429, headers: { "Retry-After": String(Math.ceil((limit.resetAt - Date.now()) / 1000)) } }
      );
    }

    const body = await req.json().catch(() => null);
    if (!body) return jsonError("Invalid request payload", 400);

    const inputRaw = sanitizeString(String(body.email || body.username || body.usernameEmail || ""), 254);
    const password = String(body.password || "");

    if (!inputRaw || !password) {
      return jsonError("Email/username and password required", 400);
    }

    // ✅ VALIDATE PASSWORD LENGTH
    if (password.length < 1 || password.length > 128) {
      return jsonError("Invalid password", 400);
    }

    const isEmail = inputRaw.includes("@");
    const normalizedEmail = isEmail ? inputRaw.toLowerCase() : null;
    const usernameSearch = isEmail ? null : inputRaw;

    let user;
    try {
      // Find user (email stored lowercase)
      user = isEmail
        ? await prisma.user.findUnique({
            where: { email: normalizedEmail },
            select: { id: true, email: true, username: true, name: true, password: true },
          })
        : await prisma.user.findUnique({
            where: { username: usernameSearch },
            select: { id: true, email: true, username: true, name: true, password: true },
          });
    } catch (dbErr) {
      console.error("Prisma error during user lookup:", dbErr);
      return jsonError("Database unavailable. Please try again later.", 500);
    }

    if (!user || !user.password) {
      return jsonError("Invalid email/username or password", 401);
    }

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return jsonError("Invalid email/username or password", 401);

    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: "7d" });

    const resp = NextResponse.json(
      {
        success: true,
        user: { id: user.id, email: user.email, username: user.username, name: user.name },
      },
      { status: 200 },
    );

    resp.cookies.set("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });

    return resp;
  } catch (err) {
    console.error("login error:", err);
    return jsonError("Internal server error", 500);
  }
}
