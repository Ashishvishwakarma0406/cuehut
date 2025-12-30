/**
 * lib/apiHelpers.js
 * 
 * Extended auth utilities for API routes. Provides additional helpers
 * like requireAuth() and requireOwnership() that throw standardized errors.
 * 
 * NOTE: This file extends lib/authHelper.js which provides the core
 * getUserIdFromRequest() function. Both files export this function with
 * identical behavior for backward compatibility.
 */
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import { prisma } from "@/lib/prisma";
import JWT_SECRET from "@/lib/jwt-config";

/**
 * Get raw JWT token from either:
 *  - an incoming Request (req.headers.cookie), OR
 *  - Next.js cookies() (awaited)
 *
 * @param {Request|null} req
 * @returns {Promise<string|null>}
 */
export async function getJwtFromCookies(req = null) {
  try {
    if (req && typeof req.headers?.get === "function") {
      const cookieHeader = req.headers.get("cookie") || "";
      const m = cookieHeader.match(/(?:^|; )token=([^;]+)/);
      return m?.[1] ?? null;
    }

    // Fallback to next/headers cookies() for server components/routes that can await it
    const cookieStore = await cookies();
    return cookieStore.get?.("token")?.value ?? null;
  } catch {
    // Silently fail - token extraction errors are expected for unauthenticated requests
    return null;
  }
}


/**
 * Return authenticated user id (or null).
 * Accepts optional Request — if provided it will use header cookie (safe for route handlers).
 *
 * @param {Request|null} req
 * @returns {Promise<string|null>}
 */
export async function getUserIdFromRequest(req = null) {
  try {
    const token = await getJwtFromCookies(req);
    if (!token) return null;
    const decoded = jwt.verify(token, JWT_SECRET);
    return decoded?.id ?? null;
  } catch {
    return null;
  }
}

/**
 * Require authentication - throws error response if not authenticated
 * @param {Request} req
 * @returns {Promise<string>} userId
 */
export async function requireAuth(req) {
  const userId = await getUserIdFromRequest(req);
  if (!userId) {
    throw { status: 401, message: "Unauthorized" };
  }
  return userId;
}

/**
 * Require ownership - throws error response if user doesn't own resource
 * @param {Request} req
 * @param {string} resourceOwnerId
 * @returns {Promise<string>} userId
 */
export async function requireOwnership(req, resourceOwnerId) {
  const userId = await requireAuth(req);
  if (userId !== resourceOwnerId) {
    throw { status: 403, message: "Forbidden" };
  }
  return userId;
}

/**
 * Returns full user object or null.
 * Use in server routes: await getAuthenticatedUser(req)
 *
 * @param {Request|null} req
 * @returns {Promise<import('@prisma/client').User|null>}
 */
export async function getAuthenticatedUser(req = null) {
  const id = await getUserIdFromRequest(req);
  if (!id) return null;
  return prisma.user.findUnique({ where: { id } });
}
