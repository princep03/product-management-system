import request from 'supertest';
import app from '@/index';
import { TestDataSource } from './setup';
import { User } from '@/entities/user.entity';

describe('Auth API', () => {
  beforeEach(async () => {
    // Clear the users table before each test
    await TestDataSource.getRepository(User).clear();
  });

  describe('POST /api/auth/register', () => {
    it('should register a new user successfully', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test@example.com',
          password: 'Password123!',
        });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('message', 'User registered successfully');
      expect(res.body.data.user).toHaveProperty('email', 'test@example.com');
      expect(res.body.data.user).not.toHaveProperty('password');
    });

    it('should fail if email is already taken', async () => {
      await request(app).post('/api/auth/register').send({
        email: 'test@example.com',
        password: 'Password123!',
      });

      const res = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test@example.com',
          password: 'Password123!',
        });

      expect(res.status).toBe(409);
      expect(res.body).toHaveProperty('message', 'Email already registered');
    });
  });

  describe('POST /api/auth/login', () => {
    it('should login user and return a JWT token', async () => {
      await request(app).post('/api/auth/register').send({
        email: 'testlogin@example.com',
        password: 'Password123!',
      });

      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'testlogin@example.com',
          password: 'Password123!',
        });

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveProperty('token');
      expect(res.body.data.user).toHaveProperty('email', 'testlogin@example.com');
    });

    it('should fail with invalid email', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'Password123!',
        });

      expect(res.status).toBe(401);
      expect(res.body).toHaveProperty('message', 'Invalid email or password');
    });

    it('should fail with incorrect password', async () => {
      await request(app).post('/api/auth/register').send({
        email: 'testlogin@example.com',
        password: 'Password123!',
      });

      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'testlogin@example.com',
          password: 'WrongPassword!',
        });

      expect(res.status).toBe(401);
      expect(res.body).toHaveProperty('message', 'Invalid email or password');
    });

    it('should handle server errors during login', async () => {
      // Force an error by sending invalid data structure that bypasses validation
      // Or mocking the service. It is easier to mock the service.
      const { AuthService } = require('@/services/auth.service');
      jest.spyOn(AuthService, 'login').mockRejectedValueOnce(new Error('Database error'));

      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'testlogin@example.com',
          password: 'Password123!',
        });

      expect(res.status).toBe(500);
      expect(res.body).toHaveProperty('message', 'An error occurred during login');
    });
  });

  describe('Server Errors in Register', () => {
    it('should handle server errors during register', async () => {
      const { AuthService } = require('@/services/auth.service');
      jest.spyOn(AuthService, 'register').mockRejectedValueOnce(new Error('Database error'));

      const res = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test@example.com',
          password: 'Password123!',
        });

      expect(res.status).toBe(500);
      expect(res.body).toHaveProperty('message', 'An error occurred during registration');
    });
  });
});
