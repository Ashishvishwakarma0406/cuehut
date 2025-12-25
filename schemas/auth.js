// schemas/auth.js
import { z } from "zod";

export const RegisterSchema = z.object({
    email: z.string().email("Invalid email address"),
    username: z.string().min(3, "Username must be at least 3 chars").max(30).regex(/^[a-zA-Z0-9_-]+$/, "Alphanumeric, _ and - only"),
    password: z.string().min(8, "Password must be at least 8 chars"),
    name: z.string().min(1, "Name is required").max(100),
});

export const LoginSchema = z.object({
    usernameEmail: z.string().min(1, "Email or Username is required"),
    password: z.string().min(1, "Password is required"),
});

export const VerifyOtpSchema = z.object({
    email: z.string().email(),
    otp: z.string().length(6, "OTP must be 6 characters"),
    name: z.string().optional(),
    username: z.string().optional(),
    password: z.string().optional(),
});
