import request from 'supertest';
import app from '@/index';
import { TestDataSource } from './setup';
import { User } from '@/entities/user.entity';
import { Category } from '@/entities/category.entity';
import { AuthService } from '@/services/auth.service';
import { CategoryService } from '@/services/category.service';

describe('Category API', () => {
  let token: string;

  beforeAll(async () => {
    await TestDataSource.getRepository(Category).clear();
    await TestDataSource.getRepository(User).clear();

    // Create a user and get token
    await request(app).post('/api/auth/register').send({
      email: 'admin_cat@example.com',
      password: 'Password123!',
    });
    const res = await request(app).post('/api/auth/login').send({
      email: 'admin_cat@example.com',
      password: 'Password123!',
    });
    token = res.body.data.token;
  });

  beforeEach(async () => {
    await TestDataSource.getRepository(Category).clear();
  });

  describe('POST /api/categories', () => {
    it('should create a new category', async () => {
      const res = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Electronics' });

      expect(res.status).toBe(201);
      expect(res.body.data.name).toBe('Electronics');
      expect(res.body.data.uniqueId).toBeDefined();
    });

    it('should return 409 if category name exists', async () => {
      await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Electronics' });

      const res = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Electronics' });

      expect(res.status).toBe(409);
      expect(res.body.message).toBe('Category with this name already exists');
    });

    it('should handle server error during creation', async () => {
      jest.spyOn(CategoryService, 'create').mockRejectedValueOnce(new Error('DB Error'));
      const res = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Fail' });

      expect(res.status).toBe(500);
      expect(res.body.message).toBe('Failed to create category');
    });
  });

  describe('GET /api/categories', () => {
    it('should get all categories', async () => {
      await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Electronics' });

      const res = await request(app)
        .get('/api/categories')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThan(0);
      expect(res.body.data[0].name).toBe('Electronics');
    });

    it('should handle server error during fetch all', async () => {
      jest.spyOn(CategoryService, 'findAll').mockRejectedValueOnce(new Error('DB Error'));
      const res = await request(app)
        .get('/api/categories')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(500);
    });
  });

  describe('GET /api/categories/:id', () => {
    it('should get category by id', async () => {
      const created = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Electronics' });

      const res = await request(app)
        .get(`/api/categories/${created.body.data.id}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.name).toBe('Electronics');
    });

    it('should return 404 for non-existent category', async () => {
      const res = await request(app)
        .get('/api/categories/non-existent-id')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(404);
    });

    it('should handle server error during fetch by id', async () => {
      jest.spyOn(CategoryService, 'findById').mockRejectedValueOnce(new Error('DB Error'));
      const res = await request(app)
        .get('/api/categories/some-id')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(500);
    });
  });

  describe('PUT /api/categories/:id', () => {
    it('should update category', async () => {
      const created = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Electronics' });

      const res = await request(app)
        .put(`/api/categories/${created.body.data.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Gadgets' });

      expect(res.status).toBe(200);
      expect(res.body.data.name).toBe('Gadgets');
    });

    it('should return 404 if updating non-existent category', async () => {
      const res = await request(app)
        .put('/api/categories/non-existent')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Gadgets' });

      expect(res.status).toBe(404);
    });

    it('should return 409 if name conflicts', async () => {
      await request(app).post('/api/categories').set('Authorization', `Bearer ${token}`).send({ name: 'Electronics' });
      const created = await request(app).post('/api/categories').set('Authorization', `Bearer ${token}`).send({ name: 'Books' });

      const res = await request(app)
        .put(`/api/categories/${created.body.data.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Electronics' });

      expect(res.status).toBe(409);
    });

    it('should handle server error during update', async () => {
      jest.spyOn(CategoryService, 'update').mockRejectedValueOnce(new Error('DB Error'));
      const res = await request(app)
        .put('/api/categories/some-id')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Gadgets' });

      expect(res.status).toBe(500);
    });
  });

  describe('DELETE /api/categories/:id', () => {
    it('should delete category', async () => {
      const created = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Electronics' });

      const res = await request(app)
        .delete(`/api/categories/${created.body.data.id}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
    });

    it('should return 404 if deleting non-existent category', async () => {
      const res = await request(app)
        .delete('/api/categories/non-existent')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(404);
    });

    it('should handle server error during delete', async () => {
      jest.spyOn(CategoryService, 'delete').mockRejectedValueOnce(new Error('DB Error'));
      const res = await request(app)
        .delete('/api/categories/some-id')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(500);
    });
  });
});
