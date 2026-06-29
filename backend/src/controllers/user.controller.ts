import { Response } from 'express';
import { AuthRequest } from '@/middleware/auth.middleware';
import { UserService } from '@/services/user.service';

export class UserController {
  static async findAll(_req: AuthRequest, res: Response): Promise<void> {
    try {
      const users = await UserService.findAll();
      res.status(200).json({ data: users });
    } catch (error: any) {
      console.error('Error fetching users:', error.message);
      res.status(500).json({ message: 'Failed to fetch users' });
    }
  }

  static async findById(req: AuthRequest, res: Response): Promise<void> {
    try {
      const user = await UserService.findById(req.params.id as string);
      if (!user) {
        res.status(404).json({ message: 'User not found' });
        return;
      }
      res.status(200).json({ data: user });
    } catch (error: any) {
      console.error('Error fetching user:', error.message);
      res.status(500).json({ message: 'Failed to fetch user' });
    }
  }

  static async update(req: AuthRequest, res: Response): Promise<void> {
    try {
      const user = await UserService.update(req.params.id as string, req.body);
      res.status(200).json({ message: 'User updated successfully', data: user });
    } catch (error: any) {
      if (error.message === 'User not found') {
        res.status(404).json({ message: error.message });
        return;
      }
      if (error.message === 'Email already in use') {
        res.status(409).json({ message: error.message });
        return;
      }
      console.error('Error updating user:', error.message);
      res.status(500).json({ message: 'Failed to update user' });
    }
  }

  static async delete(req: AuthRequest, res: Response): Promise<void> {
    try {
      await UserService.delete(req.params.id as string);
      res.status(200).json({ message: 'User deleted successfully' });
    } catch (error: any) {
      if (error.message === 'User not found') {
        res.status(404).json({ message: error.message });
        return;
      }
      console.error('Error deleting user:', error.message);
      res.status(500).json({ message: 'Failed to delete user' });
    }
  }
}
