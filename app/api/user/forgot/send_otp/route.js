import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { sendEmailOtp } from "@/lib/sendotp";
import { sanitizeString } from "@/lib/validation";
import { getClientIdentifier, rateLimit } from "@/lib/rateLimit";

export async function POST(req) {
  try {
    // ✅ RATE LIMITING
    const clientId = getClientIdentifier(req);
    const { success, reset } = await rateLimit(`forgot_send_otp:${clientId}`, 5, 900); // 5 requests per 15 minutes

    if (!success) {
      const retryAfter = Math.ceil(Math.max(0, reset - Date.now() / 1000));
      return NextResponse.json(
        { error: "Too many reset attempts. Please wait 15 minutes and try again." },
        { status: 429, headers: { "Retry-After": String(retryAfter) } }
      );
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const { identifier } = body;

    if (!identifier) {
      return NextResponse.json({ error: "Enter username or email" }, { status: 400 });
    }

    // ✅ SANITIZE INPUT
    const sanitizedIdentifier = sanitizeString(identifier, 254);
    if (!sanitizedIdentifier) {
      return NextResponse.json({ error: "Invalid identifier" }, { status: 400 });
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: sanitizedIdentifier }, { username: sanitizedIdentifier }],
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "User does not exist, please register." },
        { status: 404 }
      );
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000));

    await prisma.oTP.upsert({
      where: { email: user.email },
      update: { code: otp, createdAt: new Date() },
      create: { email: user.email, code: otp },
    });

    await sendEmailOtp(user.email, otp);

    return NextResponse.json({
      message: "OTP sent to registered email.",
      email: user.email,
    });
  } catch (e) {
    console.error("forgot/send_otp error:", e);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
