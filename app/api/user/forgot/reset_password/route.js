// app/api/user/forgot/reset_password/route.js
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { isValidEmail, isValidPassword } from "@/lib/validation";
import { getClientIdentifier, rateLimit } from "@/lib/rateLimit";

export async function POST(req) {
  try {
    // ✅ RATE LIMITING
    const clientId = getClientIdentifier(req);
    const { success, reset } = await rateLimit(`reset_password:${clientId}`, 5, 900); // 5 requests per 15 minutes

    if (!success) {
      const retryAfter = Math.ceil(Math.max(0, reset - Date.now() / 1000));
      return NextResponse.json(
        { error: "Too many password reset attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": String(retryAfter) } }
      );
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const { email, otp, password } = body;

    if (!email || !otp || !password) {
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });
    }

    // ✅ VALIDATE INPUTS
    if (!isValidEmail(email)) {
      return NextResponse.json({ error: "Invalid email format" }, { status: 400 });
    }

    if (!isValidPassword(password)) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters with letters and numbers" },
        { status: 400 }
      );
    }

    // ✅ VERIFY OTP FIRST
    const record = await prisma.oTP.findUnique({ where: { email } });
    if (!record || record.code !== otp) {
      return NextResponse.json({ error: "Invalid or expired OTP" }, { status: 401 });
    }

    // ✅ CHECK OTP EXPIRATION (10 minutes)
    const otpAge = Date.now() - record.createdAt.getTime();
    const TEN_MINUTES = 10 * 60 * 1000;
    if (otpAge > TEN_MINUTES) {
      await prisma.oTP.delete({ where: { email } });
      return NextResponse.json({ error: "OTP expired" }, { status: 401 });
    }

    const hashed = await bcrypt.hash(password, 12);

    await prisma.user.update({
      where: { email },
      data: { password: hashed },
    });

    // ✅ DELETE OTP AFTER USE (single-use)
    await prisma.oTP.delete({ where: { email } });

    return NextResponse.json({ message: "Password updated successfully" });
  } catch (e) {
    console.error("Reset password error:", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
