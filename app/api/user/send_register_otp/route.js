// app/api/user/send_register_otp/route.js
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { sendEmailOtp } from "@/lib/sendotp";

export async function POST(req) {
  try {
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
