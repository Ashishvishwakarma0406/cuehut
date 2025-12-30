import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import prisma from "@/lib/prisma";
import JWT_SECRET from "@/lib/jwt-config";
import { LoginSchema } from "@/schemas/auth";
import { rateLimit, getClientIdentifier } from "@/lib/rateLimit";
import { apiSuccess, apiError } from "@/lib/api-response";

export async function POST(req) {
  try {
    const clientId = getClientIdentifier(req);
    const { success } = await rateLimit(`login:${clientId}`, 5, 900);

    if (!success) {
      return apiError("Too many requests", "RATE_LIMIT_EXCEEDED", 429);
    }

    const body = await req.json().catch(() => null);
    if (!body) return apiError("Invalid request body", "INVALID_BODY");

    const validation = LoginSchema.safeParse(body);
    if (!validation.success) {
      return apiError(validation.error.issues?.[0]?.message || "Invalid input", "VALIDATION_ERROR");
    }

    const { usernameEmail, password } = validation.data;
    const isEmail = usernameEmail.includes("@");

    const user = await prisma.user.findFirst({
      where: isEmail
        ? { email: usernameEmail.toLowerCase() }
        : { username: usernameEmail },
    });

    if (!user || !user.password) {
      return apiError("Invalid credentials", "INVALID_CREDENTIALS", 401);
    }

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return apiError("Invalid credentials", "INVALID_CREDENTIALS", 401);

    const token = jwt.sign(
      { id: user.id, email: user.email, username: user.username },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    const response = apiSuccess({
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        name: user.name,
      }
    });

    response.cookies.set("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });

    return response;

  } catch (err) {
    return apiError("Internal server error", "INTERNAL_ERROR", 500, err);
  }
}
