import prisma from "@/lib/prisma";
import { sendEmailOtp } from "@/lib/sendotp";
import { RegisterSchema } from "@/schemas/auth";
import { rateLimit, getClientIdentifier } from "@/lib/rateLimit";
import { apiSuccess, apiError } from "@/lib/api-response";
import logger from "@/lib/logger";

export async function POST(req) {
  try {
    const clientId = getClientIdentifier(req);
    const { success, reset } = await rateLimit(`send_otp:${clientId}`, 5, 900); // 5 req / 15 mins

    if (!success) {
      return apiError("Too many requests. Please try again later.", "RATE_LIMIT_EXCEEDED", 429);
    }

    const body = await req.json().catch(() => null);
    if (!body) return apiError("Invalid request body", "INVALID_BODY");

    // Zod Validation
    const validation = RegisterSchema.safeParse(body);
    if (!validation.success) {
      return apiError(validation.error.errors[0].message, "VALIDATION_ERROR");
    }

    const { name, username, email } = validation.data;

    // Check existing user
    const [userByUsername, userByEmail] = await Promise.all([
      prisma.user.findUnique({ where: { username }, select: { id: true } }),
      prisma.user.findUnique({ where: { email }, select: { id: true } }),
    ]);

    if (userByUsername) return apiError("Username is already taken", "USERNAME_TAKEN", 409);
    if (userByEmail) return apiError("Email is already registered", "EMAIL_TAKEN", 409);

    // Generate OTP
    const otp = String(Math.floor(100000 + Math.random() * 900000));

    await prisma.oTP.upsert({
      where: { email },
      update: { code: otp, createdAt: new Date() },
      create: { email, code: otp },
    });

    // Send Email (Async but we await it for reliability in this critical step)
    try {
      await sendEmailOtp(email, otp);
    } catch (emailError) {
      logger.error({ err: emailError, email }, "Failed to send OTP email");
      return apiError("Failed to send OTP email", "EMAIL_SEND_FAILED", 500);
    }

    return apiSuccess({ message: "OTP sent successfully" });

  } catch (err) {
    return apiError("Internal server error", "INTERNAL_ERROR", 500, err);
  }
}
