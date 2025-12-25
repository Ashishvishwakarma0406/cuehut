// app/api/user/forgot/verify_otp/route.js
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { isValidEmail } from "@/lib/validation";
import { getClientIdentifier, rateLimit } from "@/lib/rateLimit";

export async function POST(req) {
  try {
    // ✅ RATE LIMITING
    const clientId = getClientIdentifier(req);
    const { success, reset } = await rateLimit(`forgot_verify_otp:${clientId}`, 10, 900); // 10 requests per 15 minutes

    if (!success) {
      const retryAfter = Math.ceil(Math.max(0, reset - Date.now() / 1000));
      return NextResponse.json(
        { error: "Too many verification attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": String(retryAfter) } }
      );
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const { email, otp } = body;

    if (!email || !otp) {
      return NextResponse.json({ error: "Email and OTP are required" }, { status: 400 });
    }

    // ✅ VALIDATE EMAIL
    if (!isValidEmail(email)) {
      return NextResponse.json({ error: "Invalid email format" }, { status: 400 });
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

    return NextResponse.json({ message: "OTP verified" });
  } catch (e) {
    console.error("Verify OTP error:", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
