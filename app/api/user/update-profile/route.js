// app/api/user/update-profile/route.js
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";

export async function PUT(req) {
  try {
    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const { email, password, name, username } = body;

    if (!email || !password || !name || !username) {
      return NextResponse.json(
        { error: "Email, password, name and username are required." },
        { status: 400 }
      );
    }

    // Find user by email
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    // Verify password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return NextResponse.json({ error: "Invalid password." }, { status: 401 });
    }

    // If username changed, ensure it's unique
    if (username !== user.username) {
      const existingUsername = await prisma.user.findUnique({
        where: { username },
        select: { id: true, username: true },
      });

      if (existingUsername) {
        return NextResponse.json(
          { error: "Username already taken." },
          { status: 409 }
        );
      }
    }

    // Perform update
    const updated = await prisma.user.update({
      where: { email },
      data: {
        name,
        username,
      },
      select: {
        email: true,
        name: true,
        username: true,
      },
    });

    return NextResponse.json(
      { message: "Profile updated successfully.", user: updated },
      { status: 200 }
    );
  } catch (err) {
    console.error("Update Profile Error:", err);
    return NextResponse.json({ error: "Internal server error." }, { status: 500 });
  }
}
