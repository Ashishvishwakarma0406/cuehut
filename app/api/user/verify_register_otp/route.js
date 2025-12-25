import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import JWT_SECRET from "@/lib/jwt-config";
import { VerifyOtpSchema } from "@/schemas/auth";
import { rateLimit, getClientIdentifier } from "@/lib/rateLimit";
import { apiSuccess, apiError } from "@/lib/api-response";

export async function POST(req) {
  try {
    const clientId = getClientIdentifier(req);
    const { success } = await rateLimit(`verify_otp:${clientId}`, 10, 900);

    if (!success) {
      return apiError("Too many requests", "RATE_LIMIT_EXCEEDED", 429);
    }

    const body = await req.json().catch(() => null);
    if (!body) return apiError("Invalid request body", "INVALID_BODY");

    const validation = VerifyOtpSchema.safeParse(body);
    if (!validation.success) {
      return apiError(validation.error.errors[0].message, "VALIDATION_ERROR");
    }

    const { email, otp, name, username, password } = validation.data;

    // We need name/username/password here because this endpoint Creates the User
    if (!name || !username || !password) {
      return apiError("Missing registration fields", "MISSING_FIELDS");
    }

    const record = await prisma.oTP.findUnique({ where: { email } });
    if (!record) return apiError("Invalid or expired OTP", "INVALID_OTP", 401);

    const otpAge = Date.now() - record.createdAt.getTime();
    if (otpAge > 10 * 60 * 1000) {
      await prisma.oTP.delete({ where: { email } });
      return apiError("OTP expired", "OTP_EXPIRED", 401);
    }

    if (record.code !== otp) {
      return apiError("Invalid OTP", "INVALID_OTP", 401);
    }

    const hashed = await bcrypt.hash(password, 12);

    // Transaction to ensure atomicity
    const user = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: { name, username, email, password: hashed },
      });
      await tx.oTP.delete({ where: { email } });
      return newUser;
    });

    const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: "7d" });
    const cookieStore = await cookies();
    
    cookieStore.set("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax", // Consider strict if possible
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });

    return apiSuccess({ message: "User registered successfully", user: { id: user.id, username: user.username } });

  } catch (err) {
    // Check for unique constraint violation (race condition)
    if (err.code === 'P2002') {
      return apiError("User already exists", "USER_EXISTS", 409);
    }
    return apiError("Internal server error", "INTERNAL_ERROR", 500, err);
  }
}
