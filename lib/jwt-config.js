// lib/jwt-config.js
/**
 * JWT Secret Configuration
 * Validates and exports JWT_SECRET with no fallbacks
 * Throws error on boot if secret is missing or invalid
 */

const JWT_SECRET = process.env.JWT_SECRET || process.env.JWT_SECRET_KEY;

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  const errorMessage = [
    "❌ JWT_SECRET is missing or invalid!",
    "",
    "JWT_SECRET must be set in your .env file and be at least 32 characters long.",
    "",
    "To generate a secure JWT_SECRET, run one of these commands:",
    "  Windows PowerShell: [Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))",
    "  Linux/Mac: openssl rand -base64 32",
    "  Node.js: node -e \"console.log(require('crypto').randomBytes(32).toString('base64'))\"",
    "",
    "Then add this line to your .env file:",
    "  JWT_SECRET=your_generated_secret_here",
    "",
    "After adding JWT_SECRET, restart your development server."
  ].join("\n");
  
  throw new Error(errorMessage);
}

export default JWT_SECRET;

