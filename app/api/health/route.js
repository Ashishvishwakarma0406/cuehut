// app/api/health/route.js
import { prisma } from "@/lib/prisma";
import redis from "@/lib/redis";
import { apiSuccess, apiError } from "@/lib/api-response";

export const dynamic = 'force-dynamic';

export async function GET() {
  const health = {
    database: "unknown",
    redis: "unknown",
    timestamp: new Date().toISOString(),
  };

  try {
    // Check Database
    await prisma.$queryRaw`SELECT 1`;
    health.database = "healthy";
  } catch (e) {
    health.database = "unhealthy";
    console.error("Health Check DB Error:", e);
  }

  try {
    // Check Redis
    await redis.ping();
    health.redis = "healthy";
  } catch (e) {
    health.redis = "unhealthy";
    console.error("Health Check Redis Error:", e);
  }

  const status = (health.database === "healthy" && health.redis === "healthy") ? 200 : 503;

  return apiSuccess(health, status);
}
