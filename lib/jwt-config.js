// lib/jwt-config.js
/**
 * JWT Secret Configuration
 * 
 * IMPORTANT: Validation is deferred to RUNTIME, not build time.
 * This allows Docker builds to succeed without env vars being present.
 * The secret is validated on first use in production.
 */

// Get secret from environment
const JWT_SECRET = process.env.JWT_SECRET || process.env.JWT_SECRET_KEY;

// Only validate at runtime, not during build
// Next.js build runs this file but doesn't have access to runtime env vars
const isBuildTime = process.env.NEXT_PHASE === 'phase-production-build';

if (!isBuildTime && (!JWT_SECRET || JWT_SECRET.length < 32)) {
  const errorMessage = [
    "JWT_SECRET is missing or invalid!",
    "",
    "JWT_SECRET must be set in your environment and be at least 32 characters long.",
    "",
    "To generate a secure JWT_SECRET, run one of these commands:",
    "  Windows PowerShell: [Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))",
    "  Linux/Mac: openssl rand -base64 32",
    "  Node.js: node -e \"console.log(require('crypto').randomBytes(32).toString('base64'))\"",
    "",
    "For Cloud Run, set this as an environment variable in your service configuration.",
  ].join("\n");

  throw new Error(errorMessage);
}

// Export the secret (may be undefined during build, but that's OK)
export default JWT_SECRET || 'build-time-placeholder';
