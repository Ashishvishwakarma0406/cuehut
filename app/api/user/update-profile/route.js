// app/api/user/update-profile/route.js
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { getUserIdFromRequest } from "@/lib/apiHelpers";
import { isValidUsername, sanitizeString } from "@/lib/validation";

export async function PUT(req) {
  try {
    // ✅ REQUIRE AUTHENTICATION
    const userId = await getUserIdFromRequest(req);
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const { password, name, username } = body;

    if (!password || !name || !username) {
      return NextResponse.json(
        { error: "Password, name and username are required." },
        { status: 400 }
      );
    }

    // ✅ Find user by authenticated userId, NOT by email from body
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    // ✅ Verify password matches current user's password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return NextResponse.json({ error: "Invalid password." }, { status: 401 });
    }

    // ✅ VALIDATE INPUTS
    if (!isValidUsername(username)) {
      return NextResponse.json(
        { error: "Username must be 3-30 characters, alphanumeric with _ or -" },
        { status: 400 }
      );
    }

    const sanitizedName = sanitizeString(name, 100);
    if (!sanitizedName || sanitizedName.length < 1) {
      return NextResponse.json({ error: "Name must be 1-100 characters" }, { status: 400 });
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
      where: { id: userId },
      data: {
        name: sanitizedName,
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
