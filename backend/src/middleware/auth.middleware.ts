import { Request, Response, NextFunction } from 'express';
import * as jwt from 'jsonwebtoken';
import { getSecret } from '@/config/secret';

export interface AuthRequest extends Request {
  userId?: string;
  userEmail?: string;
}

export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ message: 'Authentication required' });
    return;
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, getSecret(), {
      algorithms: ['HS256'],
    }) as jwt.JwtPayload;

    if (!decoded.sub || !decoded.email) {
      res.status(401).json({ message: 'Invalid token payload' });
      return;
    }

    req.userId = decoded.sub as string;
    req.userEmail = decoded.email as string;
    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({ message: 'Token expired' });
      return;
    }
    res.status(401).json({ message: 'Invalid token' });
    return;
  }
}
