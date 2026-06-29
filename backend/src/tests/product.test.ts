import request from 'supertest';
import app from '@/index';
import { TestDataSource } from './setup';
import { User } from '@/entities/user.entity';
import { Category } from '@/entities/category.entity';
import { Product } from '@/entities/product.entity';
import bcrypt from 'bcrypt';

describe('Product API', () => {
  let userToken = '';
  let categoryId = '';
  let categoryUniqueId = '';

  beforeAll(async () => {
    // Setup a user and token for protected routes
    const userRepo = TestDataSource.getRepository(User);
    const hashedPassword = await bcrypt.hash('Password123!', 10);
    const user = userRepo.create({
      email: 'product_test@example.com',
      password: hashedPassword,
    });
    await userRepo.save(user);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'product_test@example.com',
      password: 'Password123!',
    });
    userToken = loginRes.body.data.token;

    // Setup a category
    const categoryRepo = TestDataSource.getRepository(Category);
    const category = categoryRepo.create({
      name: 'Electronics',
    });
    const savedCategory = await categoryRepo.save(category);
    categoryId = savedCategory.id;
    categoryUniqueId = savedCategory.uniqueId;
  });

  beforeEach(async () => {
    // Clear products before each test
    await TestDataSource.getRepository(Product).clear();
  });

  describe('GET /api/products', () => {
    it('should return empty list when no products exist', async () => {
      const res = await request(app)
        .get('/api/products')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toEqual([]);
      expect(res.body.total).toBe(0);
    });

    it('should create a product and fetch it', async () => {
      // 1. Create product
      const createRes = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          name: 'Test Product',
          price: 99.99,
          categoryId: categoryId,
        });

      expect(createRes.status).toBe(201);
      expect(createRes.body.data.name).toBe('Test Product');

      // 2. Fetch product list
      const fetchRes = await request(app)
        .get('/api/products')
        .set('Authorization', `Bearer ${userToken}`);

      expect(fetchRes.status).toBe(200);
      expect(fetchRes.body.data.length).toBe(1);
      expect(fetchRes.body.data[0].name).toBe('Test Product');
      expect(fetchRes.body.data[0].category.uniqueId).toBe(categoryUniqueId);
    });

    it('should handle server error during fetch all', async () => {
      const { ProductService } = require('@/services/product.service');
      jest.spyOn(ProductService, 'findAll').mockRejectedValueOnce(new Error('DB Error'));
      const res = await request(app)
        .get('/api/products')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(500);
    });
  });

  describe('POST /api/products', () => {
    it('should return 404 if category not found', async () => {
      const res = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          name: 'Test',
          price: 10,
          categoryId: '00000000-0000-0000-0000-000000000000',
        });
      expect(res.status).toBe(404);
      expect(res.body.message).toBe('Category not found');
    });

    it('should handle server error during create', async () => {
      const { ProductService } = require('@/services/product.service');
      jest.spyOn(ProductService, 'create').mockRejectedValueOnce(new Error('DB Error'));
      const res = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          name: 'Test',
          price: 10,
          categoryId,
        });
      expect(res.status).toBe(500);
    });

    it('should return 400 for invalid image file format', async () => {
      const fs = require('fs');
      fs.writeFileSync('fake.jpg', 'this is text, not an image');
      const res = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${userToken}`)
        .field('name', 'Test')
        .field('price', 10)
        .field('categoryId', categoryId)
        .attach('image', 'fake.jpg');
      fs.unlinkSync('fake.jpg');
      expect(res.status).toBe(400);
      expect(res.body.message).toContain('Invalid image file');
    });
  });

  describe('GET /api/products/:id', () => {
    it('should fetch product by id', async () => {
      const createRes = await request(app).post('/api/products').set('Authorization', `Bearer ${userToken}`).send({ name: 'Prod', price: 10, categoryId });
      const res = await request(app).get(`/api/products/${createRes.body.data.id}`).set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.name).toBe('Prod');
    });

    it('should return 404 for non-existent product', async () => {
      const res = await request(app).get('/api/products/00000000-0000-0000-0000-000000000000').set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(404);
    });

    it('should handle server error during fetch by id', async () => {
      const { ProductService } = require('@/services/product.service');
      jest.spyOn(ProductService, 'findById').mockRejectedValueOnce(new Error('DB Error'));
      const res = await request(app).get('/api/products/some-id').set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(500);
    });
  });

  describe('PUT /api/products/:id', () => {
    it('should update product', async () => {
      const createRes = await request(app).post('/api/products').set('Authorization', `Bearer ${userToken}`).send({ name: 'Prod', price: 10, categoryId });
      const res = await request(app).put(`/api/products/${createRes.body.data.id}`).set('Authorization', `Bearer ${userToken}`).send({ name: 'Updated', price: 20, categoryId });
      expect(res.status).toBe(200);
      expect(res.body.data.name).toBe('Updated');
    });

    it('should return 404 for non-existent product', async () => {
      const res = await request(app).put('/api/products/00000000-0000-0000-0000-000000000000').set('Authorization', `Bearer ${userToken}`).send({ name: 'Updated', price: 20, categoryId });
      expect(res.status).toBe(404);
    });

    it('should return 404 if category not found', async () => {
      const createRes = await request(app).post('/api/products').set('Authorization', `Bearer ${userToken}`).send({ name: 'Prod', price: 10, categoryId });
      const res = await request(app).put(`/api/products/${createRes.body.data.id}`).set('Authorization', `Bearer ${userToken}`).send({ name: 'Updated', price: 20, categoryId: '00000000-0000-0000-0000-000000000000' });
      expect(res.status).toBe(404);
    });

    it('should handle server error during update', async () => {
      const { ProductService } = require('@/services/product.service');
      jest.spyOn(ProductService, 'update').mockRejectedValueOnce(new Error('DB Error'));
      const res = await request(app).put('/api/products/some-id').set('Authorization', `Bearer ${userToken}`).send({ name: 'Updated', price: 20, categoryId });
      expect(res.status).toBe(500);
    });

    it('should return 400 for invalid image file format on update', async () => {
      const createRes = await request(app).post('/api/products').set('Authorization', `Bearer ${userToken}`).send({ name: 'Prod', price: 10, categoryId });
      const fs = require('fs');
      fs.writeFileSync('fake2.jpg', 'this is text, not an image');
      const res = await request(app)
        .put(`/api/products/${createRes.body.data.id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .field('name', 'Updated')
        .field('price', 20)
        .field('categoryId', categoryId)
        .attach('image', 'fake2.jpg');
      fs.unlinkSync('fake2.jpg');
      expect(res.status).toBe(400);
      expect(res.body.message).toContain('Invalid image file');
    });
  });

  describe('DELETE /api/products/:id', () => {
    it('should delete product', async () => {
      const createRes = await request(app).post('/api/products').set('Authorization', `Bearer ${userToken}`).send({ name: 'Prod', price: 10, categoryId });
      const res = await request(app).delete(`/api/products/${createRes.body.data.id}`).set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(200);
    });

    it('should return 404 for non-existent product', async () => {
      const res = await request(app).delete('/api/products/00000000-0000-0000-0000-000000000000').set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(404);
    });

    it('should handle server error during delete', async () => {
      const { ProductService } = require('@/services/product.service');
      jest.spyOn(ProductService, 'delete').mockRejectedValueOnce(new Error('DB Error'));
      const res = await request(app).delete('/api/products/some-id').set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(500);
    });
  });

  describe('POST /api/products/bulk-upload', () => {
    it('should return 400 if no file is provided', async () => {
      const res = await request(app).post('/api/products/bulk-upload').set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(400);
      expect(res.body.message).toBe('CSV file is required');
    });

    it('should handle server error during bulk upload', async () => {
      const { ProductService } = require('@/services/product.service');
      jest.spyOn(ProductService, 'bulkUpload').mockRejectedValueOnce(new Error('DB Error'));
      const fs = require('fs');
      fs.writeFileSync('test.csv', 'name,price,categoryUniqueId\n');
      const res = await request(app).post('/api/products/bulk-upload').set('Authorization', `Bearer ${userToken}`).attach('file', 'test.csv');
      fs.unlinkSync('test.csv');
      expect(res.status).toBe(500);
    });

    it('should process valid bulk upload successfully', async () => {
      const fs = require('fs');
      const csvContent = `name,price,category\nValid Product 1,10.50,Electronics\nValid Product 2,20.00,Electronics`;
      fs.writeFileSync('valid.csv', csvContent);
      
      const res = await request(app).post('/api/products/bulk-upload').set('Authorization', `Bearer ${userToken}`).attach('file', 'valid.csv');
      fs.unlinkSync('valid.csv');
      
      expect(res.status).toBe(200);
      expect(res.body.data.total).toBe(2);
      expect(res.body.data.inserted).toBe(2);
      expect(res.body.data.failed).toBe(0);
    });

    it('should handle row-level validation errors', async () => {
      const fs = require('fs');
      const csvContent = `name,price,category\n,10.50,${categoryUniqueId}\nInvalid Price,-5,${categoryUniqueId}\nBad Category,10.50,invalid-category`;
      fs.writeFileSync('invalid-rows.csv', csvContent);
      
      const res = await request(app).post('/api/products/bulk-upload').set('Authorization', `Bearer ${userToken}`).attach('file', 'invalid-rows.csv');
      fs.unlinkSync('invalid-rows.csv');
      
      expect(res.status).toBe(200);
      expect(res.body.data.total).toBe(3);
      expect(res.body.data.inserted).toBe(0);
      expect(res.body.data.failed).toBe(3);
      expect(res.body.data.errors[0].message).toContain('Missing product name');
      expect(res.body.data.errors[1].message).toContain('Invalid price');
      expect(res.body.data.errors[2].message).toContain('Category not found');
    });
  });

  describe('GET /api/products/report/csv', () => {
    it('should handle server error during export', async () => {
      const { ProductService } = require('@/services/product.service');
      jest.spyOn(ProductService, 'streamAllProducts').mockRejectedValueOnce(new Error('DB Error'));
      const res = await request(app).get('/api/products/report/csv').set('Authorization', `Bearer ${userToken}`);
      // Status will be 200 because headers are flushed before the error occurs in streamAllProducts
      expect(res.status).toBe(200);
      expect(res.text).toBe('UniqueID,Name,Price,Category,Image,CreatedAt\n');
    });

    it('should download csv successfully with products', async () => {
      await request(app).post('/api/products').set('Authorization', `Bearer ${userToken}`).send({ name: 'Prod1', price: 10, categoryId });
      const res = await request(app).get('/api/products/report/csv').set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(200);
      expect(res.text).toContain('Prod1');
    });
  });

  describe('GET /api/products/report/xlsx', () => {
    it('should download xlsx successfully', async () => {
      await request(app).post('/api/products').set('Authorization', `Bearer ${userToken}`).send({ name: 'Prod2', price: 20, categoryId });
      const res = await request(app).get('/api/products/report/xlsx').set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toContain('spreadsheetml.sheet');
    });

    it('should handle server error during export', async () => {
      const { ProductService } = require('@/services/product.service');
      jest.spyOn(ProductService, 'streamAllProducts').mockRejectedValueOnce(new Error('DB Error'));
      const res = await request(app).get('/api/products/report/xlsx').set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(200);
    });
  });

  describe('GET /api/images/:filename', () => {
    it('should serve image successfully', async () => {
      const fs = require('fs');
      const path = require('path');
      const { UPLOAD_DIR } = require('@/middleware/upload.middleware');
      if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
      const testFile = path.join(UPLOAD_DIR, 'test-image.jpg');
      fs.writeFileSync(testFile, 'fake image data');
      
      const res = await request(app).get('/api/images/test-image.jpg');
      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toContain('image/jpeg');
      
      fs.unlinkSync(testFile);
    });

    it('should return 404 for non-existent image', async () => {
      const res = await request(app).get('/api/images/does-not-exist.jpg');
      expect(res.status).toBe(404);
    });
  });
});
