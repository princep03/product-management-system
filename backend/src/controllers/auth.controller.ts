import { Request, Response } from 'express';
import { AuthService } from '@/services/auth.service';

export class AuthController {
  static async register(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;
      const result = await AuthService.register(email, password);
      res.status(201).json({
        message: 'User registered successfully',
        data: result,
      });
    } catch (error: any) {
      if (error.message === 'Email already registered') {
        res.status(409).json({ message: error.message });
        return;
      }
      console.error('Registration error:', error.message);
      res.status(500).json({ message: 'An error occurred during registration' });
    }
  }

  static async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;
      const result = await AuthService.login(email, password);
      res.status(200).json({
        message: 'Login successful',
        data: result,
      });
    } catch (error: any) {
      if (error.message === 'Invalid credentials') {
        res.status(401).json({ message: 'Invalid email or password' });
        return;
      }
      console.error('Login error:', error.message);
      res.status(500).json({ message: 'An error occurred during login' });
    }
  }
}
