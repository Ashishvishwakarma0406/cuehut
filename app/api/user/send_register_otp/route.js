// app/api/user/send_register_otp/route.js
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { sendEmailOtp } from "@/lib/sendotp";
import { isValidEmail, isValidUsername, isValidPassword, sanitizeString } from "@/lib/validation";
import { getClientIdentifier, rateLimitMiddleware } from "@/lib/rateLimit";

export async function POST(req) {
  try {
    // ✅ RATE LIMITING
    const clientId = getClientIdentifier(req);
    const limit = rateLimitMiddleware(`send_otp:${clientId}`, 5, 15 * 60 * 1000); // 5 requests per 15 minutes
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

    const { name, username, email, password } = body;

    if (!name || !username || !email || !password) {
      return NextResponse.json(
        { error: "All fields are required" },
        { status: 400 }
      );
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

    // Check for username and email separately
    const userByUsername = await prisma.user.findUnique({
      where: { username },
      select: { id: true }
    });

    const userByEmail = await prisma.user.findUnique({
      where: { email },
      select: { id: true }
    });

    // Provide accurate messages
    if (userByUsername && userByEmail) {
      return NextResponse.json(
        { error: "Email and username are already registered." },
        { status: 409 }
      );
    }

    if (userByUsername) {
      return NextResponse.json(
        { error: "The username is already taken, please try a different one." },
        { status: 409 }
      );
    }

    if (userByEmail) {
      return NextResponse.json(
        { error: "This email is already registered." },
        { status: 409 }
      );
    }

    // Generate OTP
    const otp = String(Math.floor(100000 + Math.random() * 900000));

    await prisma.oTP.upsert({
      where: { email },
      update: { code: otp, createdAt: new Date() },
      create: { email, code: otp },
    });

    await sendEmailOtp(email, otp);

    return NextResponse.json({ message: "OTP sent" }, { status: 200 });

  } catch (err) {
    console.error("send_register_otp:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
