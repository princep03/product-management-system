import request from 'supertest';
import app from '@/index';
import { TestDataSource } from './setup';
import { User } from '@/entities/user.entity';
import { UserService } from '@/services/user.service';

describe('User API', () => {
  let token: string;
  let userId: string;

  beforeAll(async () => {
    await TestDataSource.getRepository(User).clear();

    const registerRes = await request(app).post('/api/auth/register').send({
      email: 'admin_user@example.com',
      password: 'Password123!',
    });
    
    userId = registerRes.body.data.user.id;

    const res = await request(app).post('/api/auth/login').send({
      email: 'admin_user@example.com',
      password: 'Password123!',
    });
    token = res.body.data.token;
  });

  beforeEach(async () => {
    // Just clear non-admin users if necessary, but we can leave it empty
    // so the admin user persists across tests
  });

  describe('GET /api/users', () => {
    it('should get all users', async () => {
      const res = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThan(0);
    });

    it('should handle server error during fetch all', async () => {
      jest.spyOn(UserService, 'findAll').mockRejectedValueOnce(new Error('DB Error'));
      const res = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(500);
    });
  });

  describe('GET /api/users/:id', () => {
    it('should get user by id', async () => {
      const res = await request(app)
        .get(`/api/users/${userId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.email).toBe('admin_user@example.com');
    });

    it('should return 404 for non-existent user', async () => {
      const res = await request(app)
        .get('/api/users/non-existent-id')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(404);
    });

    it('should handle server error during fetch by id', async () => {
      jest.spyOn(UserService, 'findById').mockRejectedValueOnce(new Error('DB Error'));
      const res = await request(app)
        .get('/api/users/some-id')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(500);
    });
  });

  describe('PUT /api/users/:id', () => {
    it('should update user', async () => {
      const res = await request(app)
        .put(`/api/users/${userId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ email: 'updated@example.com' });

      expect(res.status).toBe(200);
      expect(res.body.data.email).toBe('updated@example.com');
    });

    it('should return 404 if updating non-existent user', async () => {
      const res = await request(app)
        .put('/api/users/non-existent')
        .set('Authorization', `Bearer ${token}`)
        .send({ email: 'updated@example.com' });

      expect(res.status).toBe(404);
    });

    it('should return 409 if email conflicts', async () => {
      // Register a second user
      await request(app).post('/api/auth/register').send({
        email: 'second@example.com',
        password: 'Password123!',
      });

      const res = await request(app)
        .put(`/api/users/${userId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ email: 'second@example.com' });

      expect(res.status).toBe(409);
    });

    it('should handle server error during update', async () => {
      jest.spyOn(UserService, 'update').mockRejectedValueOnce(new Error('DB Error'));
      const res = await request(app)
        .put(`/api/users/${userId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ email: 'updated@example.com' });

      expect(res.status).toBe(500);
    });
  });

  describe('DELETE /api/users/:id', () => {
    it('should delete user', async () => {
      const res = await request(app)
        .delete(`/api/users/${userId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
    });

    it('should return 404 if deleting non-existent user', async () => {
      const res = await request(app)
        .delete('/api/users/non-existent')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(404);
    });

    it('should handle server error during delete', async () => {
      jest.spyOn(UserService, 'delete').mockRejectedValueOnce(new Error('DB Error'));
      const res = await request(app)
        .delete(`/api/users/${userId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(500);
    });
  });
});
