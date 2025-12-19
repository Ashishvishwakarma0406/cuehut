// app/api/_init.js
/**
 * Server-only environment validation bootstrap
 * 
 * This file runs once per server runtime to validate environment variables
 * before any API logic executes. It fails fast if required env vars are missing.
 * 
 * This file is imported as a side-effect in app/api/health/route.js to ensure
 * it executes early in the request lifecycle.
 * 
 * IMPORTANT: This file must NEVER be imported on the client side.
 */

import { validateEnv } from "@/lib/env-validation";

// Execute validation immediately - throws if required env vars are missing
// This ensures the server fails fast on startup if misconfigured
validateEnv(true);

