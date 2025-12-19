// lib/prisma.js
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis;

export const prisma =
  globalForPrisma.__prisma__ ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
    errorFormat: "minimal",
  });

/**
 * ✅ IMPORTANT
 * - Do NOT connect during `next build`
 * - Connect only when the server is actually running
 */
const isBuildTime =
  process.env.NEXT_PHASE === "phase-production-build";

if (!isBuildTime) {
  prisma.$connect().catch((err) => {
    console.error("Failed to connect to database:", err);
    process.exit(1);
  });
}

// Prevent multiple Prisma instances in development
if (process.env.NODE_ENV !== "production") {
  globalForPrisma.__prisma__ = prisma;
}

export default prisma;
