import { AppDataSource } from '@/config/database';
import { User } from '@/entities/user.entity';

const userRepository = () => AppDataSource.getRepository(User);

export class UserService {
  static async findAll(): Promise<User[]> {
    return userRepository().find({
      order: { createdAt: 'DESC' },
    });
  }

  static async findById(id: string): Promise<User | null> {
    return userRepository().findOne({ where: { id } });
  }

  static async update(id: string, data: Partial<User>): Promise<User> {
    const user = await userRepository().findOne({ where: { id } });
    if (!user) {
      throw new Error('User not found');
    }

    // Only allow updating email (password changes should go through a dedicated flow)
    if (data.email) {
      // Check if email is already taken by another user
      const existing = await userRepository().findOne({ where: { email: data.email } });
      if (existing && existing.id !== id) {
        throw new Error('Email already in use');
      }
      user.email = data.email;
    }

    return userRepository().save(user);
  }

  static async delete(id: string): Promise<void> {
    const user = await userRepository().findOne({ where: { id } });
    if (!user) {
      throw new Error('User not found');
    }
    await userRepository().remove(user);
  }
}
