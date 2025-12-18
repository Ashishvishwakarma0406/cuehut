// app/api/user/forgot/send_otp/route.js
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { sendEmailOtp } from "@/lib/sendotp";

export async function POST(req) {
  try {
    const { identifier } = await req.json();

    if (!identifier) {
      return NextResponse.json({ error: "Enter username or email" }, { status: 400 });
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: identifier }, { username: identifier }],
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
