import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || 'jalrakshak_super_secret_production_key_2026_safe';

export interface TokenPayload {
    userId: string;
    email: string;
    role: 'admin' | 'citizen';
}

export class AuthService {
    public static async hashPassword(password: string): Promise<string> {
        return bcrypt.hash(password, 10);
    }

    public static async comparePassword(password: string, hash: string): Promise<boolean> {
        return bcrypt.compare(password, hash);
    }

    public static generateToken(payload: TokenPayload): string {
        return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
    }

    public static verifyToken(token: string): TokenPayload {
        return jwt.verify(token, JWT_SECRET) as TokenPayload;
    }
}
