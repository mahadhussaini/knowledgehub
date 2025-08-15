import { UserRole } from '../../users/entities/user.entity';

export interface JwtPayload {
  sub: string; // User ID
  email: string;
  role: UserRole;
  type?: string; // For special tokens like password reset, email verification
  iat?: number; // Issued at
  exp?: number; // Expiration
} 