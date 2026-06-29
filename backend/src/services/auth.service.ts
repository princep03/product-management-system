import * as bcrypt from 'bcrypt';
import * as jwt from 'jsonwebtoken';
import { AppDataSource } from '@/config/database';
import { User } from '@/entities/user.entity';
import { getSecret } from '@/config/secret';

const userRepository = () => AppDataSource.getRepository(User);

const BCRYPT_ROUNDS = 12;

export class AuthService {
  static async register(email: string, password: string): Promise<{ user: Partial<User>; token: string }> {
    const existing = await userRepository().findOne({ where: { email } });
    if (existing) {
      throw new Error('Email already registered');
    }

    const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);

    const user = userRepository().create({
      email,
      password: hashedPassword,
    });

    await userRepository().save(user);

    const token = AuthService.generateToken(user);

    return {
      user: { id: user.id, email: user.email, createdAt: user.createdAt },
      token,
    };
  }

  static async login(email: string, password: string): Promise<{ user: Partial<User>; token: string }> {
    // Explicitly select password field for comparison
    const user = await userRepository()
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.email = :email', { email })
      .getOne();

    if (!user) {
      // Use generic message to prevent user enumeration
      throw new Error('Invalid credentials');
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      throw new Error('Invalid credentials');
    }

    const token = AuthService.generateToken(user);

    return {
      user: { id: user.id, email: user.email, createdAt: user.createdAt },
      token,
    };
  }

  private static generateToken(user: User): string {
    const expiresIn = process.env.JWT_EXPIRES_IN || '1h';

    return jwt.sign(
      {
        sub: user.id,
        email: user.email,
      },
      getSecret(),
      {
        algorithm: 'HS256' as jwt.Algorithm,
        expiresIn: expiresIn as any,
      }
    );
  }
}
