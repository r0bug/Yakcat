// Single source of truth for JWT configuration
const secret = process.env.NEXTAUTH_SECRET || process.env.JWT_SECRET;

if (!secret) {
  throw new Error('JWT_SECRET or NEXTAUTH_SECRET environment variable must be set');
}

export const JWT_SECRET: string = secret;

// Export this to ensure all files use the same secret
export function getJWTSecret(): string {
  return JWT_SECRET;
}