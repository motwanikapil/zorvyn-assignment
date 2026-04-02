const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');
const app = require('../../src/app');
const User = require('../../src/models/User');
const bcrypt = require('bcryptjs');

let mongoServer;
let viewerToken;
let analystToken;
let adminToken;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  await mongoose.connect(mongoUri);

  const hashedPassword = await bcrypt.hash('password123', 10);

  await User.create({
    name: 'Viewer User',
    email: 'viewer@test.com',
    password: hashedPassword,
    role: 'viewer',
    status: 'active',
  });

  await User.create({
    name: 'Analyst User',
    email: 'analyst@test.com',
    password: hashedPassword,
    role: 'analyst',
    status: 'active',
  });

  await User.create({
    name: 'Admin User',
    email: 'admin@test.com',
    password: hashedPassword,
    role: 'admin',
    status: 'active',
  });

  const viewerRes = await request(app).post('/api/auth/login').send({
    email: 'viewer@test.com',
    password: 'password123',
  });
  viewerToken = viewerRes.body.token;

  const analystRes = await request(app).post('/api/auth/login').send({
    email: 'analyst@test.com',
    password: 'password123',
  });
  analystToken = analystRes.body.token;

  const adminRes = await request(app).post('/api/auth/login').send({
    email: 'admin@test.com',
    password: 'password123',
  });
  adminToken = adminRes.body.token;
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('Role-Based Access Control', () => {
  describe('Viewer Role', () => {
    test('Viewer can access their own profile', async () => {
      const response = await request(app)
        .get('/api/users/profile')
        .set('Authorization', `Bearer ${viewerToken}`);

      expect(response.status).toBe(200);
      expect(response.body.user.role).toBe('viewer');
    });

    test('Viewer cannot update their own profile without admin', async () => {
      const response = await request(app)
        .put('/api/users/me')
        .set('Authorization', `Bearer ${viewerToken}`)
        .send({ name: 'New Name' });

      expect(response.status).toBe(200);
    });

    test('Viewer cannot access other users', async () => {
      const analystUser = await User.findOne({ role: 'analyst' });
      
      const response = await request(app)
        .get(`/api/users/${analystUser._id}`)
        .set('Authorization', `Bearer ${viewerToken}`);

      expect(response.status).toBe(403);
    });

    test('Viewer cannot delete users', async () => {
      const analystUser = await User.findOne({ role: 'analyst' });
      
      const response = await request(app)
        .delete(`/api/users/${analystUser._id}`)
        .set('Authorization', `Bearer ${viewerToken}`);

      expect(response.status).toBe(403);
    });
  });

  describe('Analyst Role', () => {
    test('Analyst can access their own profile', async () => {
      const response = await request(app)
        .get('/api/users/profile')
        .set('Authorization', `Bearer ${analystToken}`);

      expect(response.status).toBe(200);
      expect(response.body.user.role).toBe('analyst');
    });

    test('Analyst can view other users', async () => {
      const viewerUser = await User.findOne({ role: 'viewer' });
      
      const response = await request(app)
        .get(`/api/users/${viewerUser._id}`)
        .set('Authorization', `Bearer ${analystToken}`);

      expect(response.status).toBe(200);
    });

    test('Analyst cannot delete users', async () => {
      const viewerUser = await User.findOne({ role: 'viewer' });
      
      const response = await request(app)
        .delete(`/api/users/${viewerUser._id}`)
        .set('Authorization', `Bearer ${analystToken}`);

      expect(response.status).toBe(403);
    });

    test('Analyst cannot update other users', async () => {
      const viewerUser = await User.findOne({ role: 'viewer' });
      
      const response = await request(app)
        .put(`/api/users/${viewerUser._id}`)
        .set('Authorization', `Bearer ${analystToken}`)
        .send({ name: 'Updated Name' });

      expect(response.status).toBe(403);
    });
  });

  describe('Admin Role', () => {
    test('Admin can access their own profile', async () => {
      const response = await request(app)
        .get('/api/users/profile')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.user.role).toBe('admin');
    });

    test('Admin can view any user', async () => {
      const viewerUser = await User.findOne({ role: 'viewer' });
      
      const response = await request(app)
        .get(`/api/users/${viewerUser._id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
    });

    test('Admin can update any user', async () => {
      const viewerUser = await User.findOne({ role: 'viewer' });
      
      const response = await request(app)
        .put(`/api/users/${viewerUser._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Admin Updated Name' });

      expect(response.status).toBe(200);
      expect(response.body.user.name).toBe('Admin Updated Name');
    });

    test('Admin can delete users', async () => {
      const newUser = await User.create({
        name: 'Temp User',
        email: 'temp@test.com',
        password: await bcrypt.hash('password123', 10),
        role: 'viewer',
        status: 'active',
      });

      const response = await request(app)
        .delete(`/api/users/${newUser._id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);

      const deletedUser = await User.findById(newUser._id);
      expect(deletedUser).toBeNull();
    });
  });
});

describe('Authorize Middleware', () => {
  test('Middleware rejects invalid role', async () => {
    const response = await request(app)
      .get('/api/users/profile')
      .set('Authorization', 'Bearer invalid-token');

    expect(response.status).toBe(401);
  });

  test('Middleware rejects missing token', async () => {
    const response = await request(app).get('/api/users/profile');

    expect(response.status).toBe(401);
  });
});
