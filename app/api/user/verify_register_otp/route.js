// app/api/user/verify_register_otp/route.js
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import JWT_SECRET from "@/lib/jwt-config";
import { isValidEmail, isValidUsername, isValidPassword, sanitizeString } from "@/lib/validation";
import { getClientIdentifier, rateLimitMiddleware } from "@/lib/rateLimit";

export async function POST(req) {
  try {
    // ✅ RATE LIMITING
    const clientId = getClientIdentifier(req);
    const limit = rateLimitMiddleware(`verify_otp:${clientId}`, 10, 15 * 60 * 1000); // 10 requests per 15 minutes
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        { status: 429, headers: { "Retry-After": String(Math.ceil((limit.resetAt - Date.now()) / 1000)) } }
      );
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const { email, otp, name, username, password } = body;

    if (!email || !otp || !name || !username || !password) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    // ✅ VALIDATE INPUTS
    if (!isValidEmail(email)) {
      return NextResponse.json({ error: "Invalid email format" }, { status: 400 });
    }

    if (!isValidUsername(username)) {
      return NextResponse.json(
        { error: "Username must be 3-30 characters, alphanumeric with _ or -" },
        { status: 400 }
      );
    }

    if (!isValidPassword(password)) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters with letters and numbers" },
        { status: 400 }
      );
    }

    const sanitizedName = sanitizeString(name, 100);
    if (!sanitizedName || sanitizedName.length < 1) {
      return NextResponse.json({ error: "Name must be 1-100 characters" }, { status: 400 });
    }

    const record = await prisma.oTP.findUnique({ where: { email } });
    if (!record) {
      return NextResponse.json({ error: "Invalid or expired OTP" }, { status: 401 });
    }

    // ✅ CHECK OTP EXPIRATION (10 minutes)
    const otpAge = Date.now() - record.createdAt.getTime();
    const TEN_MINUTES = 10 * 60 * 1000;
    if (otpAge > TEN_MINUTES) {
      await prisma.oTP.delete({ where: { email } });
      return NextResponse.json({ error: "OTP expired" }, { status: 401 });
    }

    if (record.code !== otp) {
      return NextResponse.json({ error: "Invalid OTP" }, { status: 401 });
    }

    const hashed = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: { name: sanitizedName, username, email, password: hashed },
    });

    // ✅ DELETE OTP AFTER USE (single-use)
    await prisma.oTP.delete({ where: { email } });

    const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: "7d" });

    const cookieStore = await cookies();
    cookieStore.set("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });

    return NextResponse.json({ message: "User registered" }, { status: 200 });
  } catch (err) {
    console.error("verify_register_otp:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
