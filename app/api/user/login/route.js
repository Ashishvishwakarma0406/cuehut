// app/api/user/login/route.js
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import prisma from "@/lib/prisma";

const JWT_SECRET = process.env.JWT_SECRET || process.env.JWT_SECRET_KEY;
const DATABASE_URL = process.env.DATABASE_URL;

function jsonError(message, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(req) {
  try {
    // Early config guards so we return a clear message instead of a generic 500
    if (!DATABASE_URL) {
      console.error("Missing DATABASE_URL env var");
      return jsonError("Server configuration missing: DATABASE_URL", 500);
    }
    if (!JWT_SECRET) {
      console.error("Missing JWT_SECRET env var");
      return jsonError("Server configuration missing: JWT_SECRET", 500);
    }

    const body = await req.json().catch(() => null);
    if (!body) return jsonError("Invalid request payload", 400);

    const inputRaw = String(body.email || body.username || body.usernameEmail || "").trim();
    const password = String(body.password || "");

    if (!inputRaw || !password) {
      return jsonError("Email/username and password required", 400);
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
